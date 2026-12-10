package core

import (
	"fmt"
	"sort"
	"strings"
	"time"

	cdx "github.com/CycloneDX/cyclonedx-go"
	"github.com/idlab-discover/aibomgen-cli/pkg/aibomgen/generator"
	"github.com/idlab-discover/aibomgen-cli/pkg/aibomgen/vulnscan"
)

// HFOptions are the Hugging Face flags shared by generate and vuln-scan.
type HFOptions struct {
	Token   string `json:"hf_token"`
	BaseURL string `json:"hf_base_url"`
	// TimeoutSeconds is per HF request; 0 uses the CLI default of 10.
	TimeoutSeconds int `json:"hf_timeout"`
}

func (o HFOptions) timeout() time.Duration {
	if o.TimeoutSeconds <= 0 {
		return 10 * time.Second
	}
	return time.Duration(o.TimeoutSeconds) * time.Second
}

// ---------------------------------------------------------------- generate

// GenerateRequest mirrors `aibomgen-cli generate`.
type GenerateRequest struct {
	HFOptions
	// ModelIDs are "org/name" or "org/name@revision".
	ModelIDs       []string `json:"model_ids"`
	NoSecurityScan bool     `json:"no_security_scan"`
	Output         Output   `json:"output"`
}

// GeneratedBOM is one produced AIBOM.
type GeneratedBOM struct {
	ModelRef  string `json:"model_ref"`
	ModelName string `json:"model_name"`
	File      File   `json:"file"`
}

// GenerateResult is returned by Generate.
type GenerateResult struct {
	BOMs []GeneratedBOM `json:"boms"`
	// Skipped lists requested models that produced no BOM (e.g. not found or gated).
	Skipped []SkippedModel `json:"skipped"`
}

// SkippedModel is a requested model the generator skipped, with the last error it reported.
type SkippedModel struct {
	ModelRef string `json:"model_ref"`
	Reason   string `json:"reason"`
}

// Progress is a generator.ProgressEvent in a JSON-friendly form.
type Progress struct {
	Type     string `json:"type"`
	ModelID  string `json:"model_id"`
	Message  string `json:"message"`
	Index    int    `json:"index"`
	Total    int    `json:"total"`
	Datasets int    `json:"datasets"`
	Error    string `json:"error,omitempty"`
}

var eventNames = map[generator.ProgressEventType]string{
	generator.EventScanStart:                 "scan_start",
	generator.EventScanComplete:              "scan_complete",
	generator.EventFetchStart:                "fetch_start",
	generator.EventFetchAPIComplete:          "fetch_api_complete",
	generator.EventFetchReadmeComplete:       "fetch_readme_complete",
	generator.EventFetchSecurityScanComplete: "fetch_security_scan_complete",
	generator.EventBuildStart:                "build_start",
	generator.EventBuildComplete:             "build_complete",
	generator.EventDatasetStart:              "dataset_start",
	generator.EventDatasetComplete:           "dataset_complete",
	generator.EventDatasetError:              "dataset_error",
	generator.EventModelComplete:             "model_complete",
	generator.EventError:                     "error",
}

// Generate fetches Hugging Face metadata and builds one AIBOM per model ID.
// File names follow the CLI: "<sanitized model-ref>.aibom.cdx.(json|xml)".
func Generate(req GenerateRequest, onProgress func(Progress)) (GenerateResult, error) {
	var ids []string
	for _, raw := range req.ModelIDs {
		if strings.TrimSpace(raw) == "" {
			continue
		}
		ref, err := generator.ParseModelRef(raw)
		if err != nil {
			return GenerateResult{}, err
		}
		ids = append(ids, ref.String())
	}
	if len(ids) == 0 {
		return GenerateResult{}, fmt.Errorf("at least one model ID is required")
	}

	opts := generator.GenerateOptions{
		HFToken:          strings.TrimSpace(req.Token),
		BaseURL:          strings.TrimSpace(req.BaseURL),
		Timeout:          req.timeout(),
		SkipSecurityScan: req.NoSecurityScan,
	}
	lastErr := map[string]string{} // model label -> last error message
	opts.OnProgress = func(e generator.ProgressEvent) {
		p := Progress{Type: eventNames[e.Type], ModelID: e.ModelID, Message: e.Message, Index: e.Index, Total: e.Total, Datasets: e.Datasets}
		if e.Error != nil {
			p.Error = e.Error.Error()
		}
		if e.Type == generator.EventError {
			lastErr[e.ModelID] = p.Message
		}
		if onProgress != nil {
			onProgress(p)
		}
	}

	discovered, err := generator.BuildFromModelIDs(ids, opts)
	if err != nil {
		return GenerateResult{}, err
	}

	res := GenerateResult{BOMs: make([]GeneratedBOM, 0, len(discovered)), Skipped: []SkippedModel{}}
	used := map[string]bool{}
	produced := map[string]bool{}
	for _, d := range discovered {
		content, err := EncodeBOM(d.BOM, req.Output)
		if err != nil {
			return GenerateResult{}, err
		}
		ref := d.Discovery.ID
		if d.Discovery.Revision != "" {
			ref += "@" + d.Discovery.Revision
		}
		base := sanitizeFileName(ref)
		name := base + ".aibom" + req.Output.Extension()
		for n := 2; used[name]; n++ {
			name = fmt.Sprintf("%s_%d.aibom%s", base, n, req.Output.Extension())
		}
		used[name] = true
		produced[ref] = true
		res.BOMs = append(res.BOMs, GeneratedBOM{
			ModelRef:  ref,
			ModelName: d.Discovery.Name,
			File:      File{Name: name, Content: content},
		})
	}
	for _, id := range ids {
		if !produced[id] {
			reason := lastErr[id]
			if reason == "" {
				reason = "no BOM was generated"
			}
			res.Skipped = append(res.Skipped, SkippedModel{ModelRef: id, Reason: reason})
		}
	}
	return res, nil
}

// ---------------------------------------------------------------- vuln-scan

// VulnScanRequest mirrors `aibomgen-cli vuln-scan`.
type VulnScanRequest struct {
	HFOptions
	BOM    string `json:"bom"`
	Enrich bool   `json:"enrich"`
	// Output is used for the enriched BOM; Name is the base file name to write.
	Output Output `json:"output"`
	Name   string `json:"name"`
}

// Finding is one CycloneDX vulnerability derived from the HF security scan.
type Finding struct {
	ID          string `json:"id"`
	Source      string `json:"source,omitempty"`
	Severity    string `json:"severity"`
	Description string `json:"description,omitempty"`
}

// ScannedFile is one repository file with a Hugging Face security status.
type ScannedFile struct {
	Path   string `json:"path"`
	Status string `json:"status"`
}

// ComponentScan is the outcome for one model or dataset component.
type ComponentScan struct {
	ComponentRef    string        `json:"component_ref"`
	ModelID         string        `json:"model_id"`
	Vulnerabilities []Finding     `json:"vulnerabilities"`
	Files           []ScannedFile `json:"files"`
	Error           string        `json:"error,omitempty"`
}

// VulnScanResult is returned by VulnScan.
type VulnScanResult struct {
	Components           []ComponentScan `json:"components"`
	TotalVulnerabilities int             `json:"total_vulnerabilities"`
	// Enriched is set when Enrich was requested.
	Enriched *File `json:"enriched,omitempty"`
}

var severityOrder = map[cdx.Severity]int{
	cdx.SeverityCritical: 0, cdx.SeverityHigh: 1, cdx.SeverityMedium: 2,
	cdx.SeverityLow: 3, cdx.SeverityInfo: 4, cdx.SeverityNone: 5, cdx.SeverityUnknown: 6,
}

// VulnScan queries the Hugging Face security scan tree for every model and
// dataset component; with Enrich the findings are written into the BOM.
func VulnScan(req VulnScanRequest) (VulnScanResult, error) {
	bom, err := DecodeBOM([]byte(req.BOM))
	if err != nil {
		return VulnScanResult{}, err
	}
	results := vulnscan.ScanBOM(bom, vulnscan.Options{
		HFToken: strings.TrimSpace(req.Token),
		BaseURL: strings.TrimSpace(req.BaseURL),
		Timeout: req.timeout(),
	})

	out := VulnScanResult{Components: make([]ComponentScan, 0, len(results))}
	for _, r := range results {
		c := ComponentScan{ComponentRef: r.ComponentRef, ModelID: r.ModelID, Vulnerabilities: []Finding{}, Files: []ScannedFile{}}
		if r.Err != nil {
			c.Error = r.Err.Error()
		}
		for _, v := range r.Vulnerabilities {
			f := Finding{ID: v.ID, Description: v.Description, Severity: string(vulnscan.HighestSeverity(v))}
			if f.ID == "" {
				f.ID = v.BOMRef
			}
			if v.Source != nil {
				f.Source = v.Source.Name
			}
			c.Vulnerabilities = append(c.Vulnerabilities, f)
		}
		sort.SliceStable(c.Vulnerabilities, func(i, j int) bool {
			return severityOrder[cdx.Severity(c.Vulnerabilities[i].Severity)] < severityOrder[cdx.Severity(c.Vulnerabilities[j].Severity)]
		})
		for _, e := range r.Entries {
			if e.SecurityFileStatus != nil {
				c.Files = append(c.Files, ScannedFile{Path: e.Path, Status: e.SecurityFileStatus.Status})
			}
		}
		out.TotalVulnerabilities += len(c.Vulnerabilities)
		out.Components = append(out.Components, c)
	}

	if req.Enrich {
		vulnscan.ApplyToDOM(bom, results)
		content, err := EncodeBOM(bom, req.Output)
		if err != nil {
			return VulnScanResult{}, err
		}
		out.Enriched = &File{Name: outputName(req.Name, "bom", req.Output), Content: content}
	}
	return out, nil
}

// outputName strips any ".cdx.json"/".json"/".xml" suffix from name and adds
// the extension for out.
func outputName(name, fallback string, out Output) string {
	base := strings.TrimSpace(name)
	for _, ext := range []string{".cdx.json", ".cdx.xml", ".json", ".xml"} {
		if strings.HasSuffix(strings.ToLower(base), ext) {
			base = base[:len(base)-len(ext)]
			break
		}
	}
	if base == "" {
		base = fallback
	}
	return base + out.Extension()
}
