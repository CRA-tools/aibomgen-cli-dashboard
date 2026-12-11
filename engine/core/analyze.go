package core

import (
	cdx "github.com/CycloneDX/cyclonedx-go"
	"github.com/idlab-discover/aibomgen-cli/pkg/aibomgen/completeness"
	"github.com/idlab-discover/aibomgen-cli/pkg/aibomgen/validator"
)

// CompletenessResult mirrors completeness.Result.
type CompletenessResult struct {
	ModelID         string                               `json:"model_id"`
	Score           float64                              `json:"score"`
	Passed          int                                  `json:"passed"`
	Total           int                                  `json:"total"`
	MissingRequired []string                             `json:"missing_required"`
	MissingOptional []string                             `json:"missing_optional"`
	DatasetResults  map[string]DatasetCompletenessResult `json:"dataset_results"`
}

// DatasetCompletenessResult mirrors completeness.DatasetResult.
type DatasetCompletenessResult struct {
	DatasetRef      string   `json:"dataset_ref"`
	Score           float64  `json:"score"`
	Passed          int      `json:"passed"`
	Total           int      `json:"total"`
	MissingRequired []string `json:"missing_required"`
	MissingOptional []string `json:"missing_optional"`
}

// Completeness runs completeness.Check, like `aibomgen-cli completeness`.
func Completeness(data []byte) (CompletenessResult, error) {
	bom, err := DecodeBOM(data)
	if err != nil {
		return CompletenessResult{}, err
	}
	r := completeness.Check(bom)
	ds := make(map[string]DatasetCompletenessResult, len(r.DatasetResults))
	for ref, d := range r.DatasetResults {
		ds[ref] = DatasetCompletenessResult{
			DatasetRef:      d.DatasetRef,
			Score:           d.Score,
			Passed:          d.Passed,
			Total:           d.Total,
			MissingRequired: keys(d.MissingRequired),
			MissingOptional: keys(d.MissingOptional),
		}
	}
	return CompletenessResult{
		ModelID:         r.ModelID,
		Score:           r.Score,
		Passed:          r.Passed,
		Total:           r.Total,
		MissingRequired: keys(r.MissingRequired),
		MissingOptional: keys(r.MissingOptional),
		DatasetResults:  ds,
	}, nil
}

// ValidateOptions mirrors the `aibomgen-cli validate` flags.
type ValidateOptions struct {
	Strict bool `json:"strict"`
	// MinScore is the minimum completeness score (0–1), enforced with or without Strict.
	MinScore float64 `json:"min_score"`
	// FailSeverity is critical|high|medium|low|info (default medium).
	FailSeverity string `json:"fail_severity"`
}

// ValidateResult mirrors validator.ValidationResult, plus the individual
// structural checks so the UI can show them separately.
type ValidateResult struct {
	ModelID           string                           `json:"model_id"`
	Valid             bool                             `json:"valid"`
	Errors            []string                         `json:"errors"`
	Warnings          []string                         `json:"warnings"`
	CompletenessScore float64                          `json:"completeness_score"`
	MissingRequired   []string                         `json:"missing_required"`
	MissingOptional   []string                         `json:"missing_optional"`
	DatasetResults    map[string]DatasetValidateResult `json:"dataset_results"`

	// Checks broken out of Errors/Warnings.
	Decoded          bool     `json:"decoded"`
	SchemaViolations []string `json:"schema_violations"`
	// SchemaSkipped explains why the JSON schema check did not run (e.g. XML input).
	SchemaSkipped string   `json:"schema_skipped,omitempty"`
	DuplicateRefs []string `json:"duplicate_refs"`
	DanglingRefs  []string `json:"dangling_refs"`
}

// DatasetValidateResult mirrors validator.DatasetValidationResult.
type DatasetValidateResult struct {
	DatasetRef        string   `json:"dataset_ref"`
	CompletenessScore float64  `json:"completeness_score"`
	MissingRequired   []string `json:"missing_required"`
	MissingOptional   []string `json:"missing_optional"`
	Errors            []string `json:"errors"`
	Warnings          []string `json:"warnings"`
}

// Validate does what validator.ValidateData does (like `aibomgen-cli validate`),
// but runs the schema check and the decode once, so it can report them separately.
// An undecodable BOM is reported as invalid, not as an error.
func Validate(data []byte, opts ValidateOptions) ValidateResult {
	sev := cdx.Severity(opts.FailSeverity)
	if sev == "" {
		sev = cdx.SeverityMedium
	}

	violations, skipped := []string(nil), "XML BOM: CycloneDX schema validation is only performed for JSON"
	if formatOf(data) == cdx.BOMFileFormatJSON {
		violations, skipped = validator.ValidateJSONSchema(data)
	}
	bom, decodeErr := DecodeBOM(data)
	var r validator.ValidationResult
	if decodeErr != nil {
		r = validator.ValidationResult{Errors: []string{decodeErr.Error()}}
	} else {
		r = validator.Validate(bom, validator.ValidationOptions{
			StrictMode:           opts.Strict,
			MinCompletenessScore: opts.MinScore,
			FailSeverity:         sev,
		})
	}
	// Same merge as validator.ValidateData.
	if len(violations) > 0 {
		r.Valid = false
		r.Errors = append(violations, r.Errors...)
	}
	if skipped != "" {
		r.Warnings = append([]string{skipped}, r.Warnings...)
	}

	out := ValidateResult{
		ModelID:           r.ModelID,
		Valid:             r.Valid,
		Errors:            nonNil(r.Errors),
		Warnings:          nonNil(r.Warnings),
		CompletenessScore: r.CompletenessScore,
		MissingRequired:   keys(r.MissingRequired),
		MissingOptional:   keys(r.MissingOptional),
		DatasetResults:    make(map[string]DatasetValidateResult, len(r.DatasetResults)),
		SchemaViolations:  nonNil(violations),
		SchemaSkipped:     skipped,
		DuplicateRefs:     []string{},
		DanglingRefs:      []string{},
	}
	for ref, d := range r.DatasetResults {
		out.DatasetResults[ref] = DatasetValidateResult{
			DatasetRef:        d.DatasetRef,
			CompletenessScore: d.CompletenessScore,
			MissingRequired:   keys(d.MissingRequired),
			MissingOptional:   keys(d.MissingOptional),
			Errors:            nonNil(d.Errors),
			Warnings:          nonNil(d.Warnings),
		}
	}

	if decodeErr == nil {
		out.Decoded = true
		out.DuplicateRefs = nonNil(validator.DuplicateBOMRefs(bom))
		out.DanglingRefs = nonNil(validator.DanglingRefs(bom))
	}
	return out
}

func nonNil(s []string) []string {
	if s == nil {
		return []string{}
	}
	return s
}
