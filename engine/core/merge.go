package core

import (
	"fmt"

	cdx "github.com/CycloneDX/cyclonedx-go"
	"github.com/idlab-discover/aibomgen-cli/pkg/aibomgen/merger"
)

// NamedBOM is an uploaded BOM file.
type NamedBOM struct {
	Name    string `json:"name"`
	Content string `json:"content"`
}

// MergeRequest mirrors `aibomgen-cli merge`.
type MergeRequest struct {
	SBOM   NamedBOM   `json:"sbom"`
	AIBOMs []NamedBOM `json:"aiboms"`
	// NoDeduplicate keeps duplicate components (CLI --no-deduplicate).
	NoDeduplicate bool   `json:"no_deduplicate"`
	Output        Output `json:"output"`
}

// MergeResult mirrors merger.MergeResult.
type MergeResult struct {
	File                File     `json:"file"`
	SBOMComponentCount  int      `json:"sbom_component_count"`
	AIBOMComponentCount int      `json:"aibom_component_count"`
	DuplicatesRemoved   int      `json:"duplicates_removed"`
	VulnerabilityCount  int      `json:"vulnerability_count"`
	SBOMComponents      []string `json:"sbom_components"`
	ModelComponents     []string `json:"model_components"`
	DatasetComponents   []string `json:"dataset_components"`
	MetadataComponent   string   `json:"metadata_component"`
}

// Merge adds the model and dataset components of each AIBOM to the SBOM.
func Merge(req MergeRequest) (MergeResult, error) {
	sbom, err := DecodeBOM([]byte(req.SBOM.Content))
	if err != nil {
		return MergeResult{}, fmt.Errorf("SBOM %s: %w", req.SBOM.Name, err)
	}
	if len(req.AIBOMs) == 0 {
		return MergeResult{}, fmt.Errorf("at least one AIBOM is required")
	}
	aiboms := make([]*cdx.BOM, 0, len(req.AIBOMs))
	for _, a := range req.AIBOMs {
		bom, err := DecodeBOM([]byte(a.Content))
		if err != nil {
			return MergeResult{}, fmt.Errorf("AIBOM %s: %w", a.Name, err)
		}
		aiboms = append(aiboms, bom)
	}

	r, err := merger.MergeAIBOMsWithSBOM(sbom, aiboms, merger.MergeOptions{DeduplicateComponents: !req.NoDeduplicate})
	if err != nil {
		return MergeResult{}, err
	}
	content, err := EncodeBOM(r.MergedBOM, req.Output)
	if err != nil {
		return MergeResult{}, err
	}
	vulns := 0
	if r.MergedBOM.Vulnerabilities != nil {
		vulns = len(*r.MergedBOM.Vulnerabilities)
	}
	return MergeResult{
		File:                File{Name: "merged" + req.Output.Extension(), Content: content},
		SBOMComponentCount:  r.SBOMComponentCount,
		AIBOMComponentCount: r.AIBOMComponentCount,
		DuplicatesRemoved:   r.DuplicatesRemoved,
		VulnerabilityCount:  vulns,
		SBOMComponents:      nonNil(r.SBOMComponents),
		ModelComponents:     nonNil(r.ModelComponents),
		DatasetComponents:   nonNil(r.DatasetComponents),
		MetadataComponent:   r.MetadataComponent,
	}, nil
}
