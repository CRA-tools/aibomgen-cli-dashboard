package core

import (
	"testing"
)

// FuzzAnalyze feeds arbitrary bytes, as a user could pick any file, through the BOM entry points.
// They must return an error or a result, never panic, since a panic kills the WebAssembly engine.
func FuzzAnalyze(f *testing.F) {
	aibom := dummyAIBOM(f)
	f.Add([]byte(aibom))
	f.Add([]byte(readFixture(f, "sbom.cdx.json")))
	f.Add([]byte(`<?xml version="1.0"?><bom xmlns="http://cyclonedx.org/schema/bom/1.6"></bom>`))
	f.Add([]byte(`{"bomFormat":"CycloneDX","specVersion":"1.6","components":[{}]}`))
	f.Add([]byte{})

	f.Fuzz(func(t *testing.T, data []byte) {
		if bom, err := DecodeBOM(data); err == nil && bom == nil {
			t.Fatal("DecodeBOM returned neither a BOM nor an error")
		}
		_, _ = Completeness(data)
		_ = Validate(data, ValidateOptions{Strict: true})
	})
}
