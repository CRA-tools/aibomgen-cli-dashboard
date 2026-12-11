package core

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"testing"

	cdx "github.com/CycloneDX/cyclonedx-go"
	"github.com/idlab-discover/aibomgen-cli/pkg/aibomgen/generator"
)

// dummyAIBOM returns the fully populated offline BOM the CLI uses in dummy mode.
func dummyAIBOM(t *testing.T) string {
	t.Helper()
	boms, err := generator.BuildDummyBOM()
	if err != nil || len(boms) == 0 {
		t.Fatalf("BuildDummyBOM: %v", err)
	}
	s, err := EncodeBOM(boms[0].BOM, Output{})
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func readFixture(t *testing.T, name string) string {
	t.Helper()
	b, err := os.ReadFile("testdata/" + name)
	if err != nil {
		t.Fatal(err)
	}
	return string(b)
}

func TestEncodeDecodeRoundTrip(t *testing.T) {
	aibom := dummyAIBOM(t)
	for _, out := range []Output{{}, {Format: "xml"}, {Spec: "1.5"}, {Format: "xml", Spec: "1.6"}} {
		s, err := EncodeBOM(mustDecode(t, aibom), out)
		if err != nil {
			t.Fatalf("%+v: %v", out, err)
		}
		if out.Format == "xml" != strings.HasPrefix(strings.TrimSpace(s), "<") {
			t.Fatalf("%+v: wrong encoding", out)
		}
		if _, err := DecodeBOM([]byte(s)); err != nil {
			t.Fatalf("%+v: decode: %v", out, err)
		}
	}
	if _, err := EncodeBOM(mustDecode(t, aibom), Output{Spec: "9.9"}); err == nil {
		t.Fatal("expected error for unknown spec")
	}
	if _, err := DecodeBOM([]byte("  ")); err == nil {
		t.Fatal("expected error for empty BOM")
	}
}

func mustDecode(t *testing.T, s string) *cdx.BOM {
	t.Helper()
	b, err := DecodeBOM([]byte(s))
	if err != nil {
		t.Fatal(err)
	}
	return b
}

func TestCompleteness(t *testing.T) {
	r, err := Completeness([]byte(dummyAIBOM(t)))
	if err != nil {
		t.Fatal(err)
	}
	if r.Total == 0 || r.Score <= 0 {
		t.Fatalf("unexpected result %+v", r)
	}
}

func TestValidate(t *testing.T) {
	r := Validate([]byte(dummyAIBOM(t)), ValidateOptions{})
	if !r.Decoded || len(r.SchemaViolations) != 0 {
		t.Fatalf("dummy BOM should decode and pass the schema: %+v", r)
	}
	if strict := Validate([]byte(dummyAIBOM(t)), ValidateOptions{MinScore: 1.01}); strict.Valid {
		t.Fatal("min score above 1 must fail")
	}
	bad := Validate([]byte(`{"bomFormat":"CycloneDX","specVersion":"1.6","components":"nope"}`), ValidateOptions{})
	if bad.Valid || bad.Decoded {
		t.Fatalf("malformed BOM must be invalid: %+v", bad)
	}
}

func TestMerge(t *testing.T) {
	r, err := Merge(MergeRequest{
		SBOM:   NamedBOM{Name: "sbom.cdx.json", Content: readFixture(t, "sbom.cdx.json")},
		AIBOMs: []NamedBOM{{Name: "a.aibom.cdx.json", Content: dummyAIBOM(t)}},
	})
	if err != nil {
		t.Fatal(err)
	}
	if r.SBOMComponentCount == 0 || len(r.ModelComponents) == 0 || r.File.Name != "merged.cdx.json" {
		t.Fatalf("unexpected merge result %+v", r)
	}
	if _, err := Merge(MergeRequest{SBOM: NamedBOM{Content: readFixture(t, "sbom.cdx.json")}}); err == nil {
		t.Fatal("expected error without AIBOMs")
	}
}

func TestCallDispatch(t *testing.T) {
	req, _ := json.Marshal(map[string]any{"bom": dummyAIBOM(t), "strict": true, "fail_severity": "high"})
	out, err := Call("validate", req, nil)
	if err != nil {
		t.Fatal(err)
	}
	var r ValidateResult
	if err := json.Unmarshal(out, &r); err != nil || !r.Decoded {
		t.Fatalf("bad validate output: %s", out)
	}
	if _, err := Call("nope", nil, nil); err == nil {
		t.Fatal("expected unknown op error")
	}
	if _, err := Call("generate", []byte(`{"model_ids":["org/m@"]}`), nil); err == nil {
		t.Fatal("expected invalid model ref error")
	}
}

func TestOutputName(t *testing.T) {
	cases := map[string]string{
		"model.aibom.cdx.json": "model.aibom.cdx.xml",
		"x.json":               "x.cdx.xml",
		"":                     "bom.cdx.xml",
	}
	for in, want := range cases {
		if got := outputName(in, "bom", Output{Format: "xml"}); got != want {
			t.Errorf("outputName(%q) = %q, want %q", in, got, want)
		}
	}
	if got := sanitizeFileName("org/m@v1.0"); got != "org_m_v1.0" {
		t.Errorf("sanitize = %q", got)
	}
}

// A Hugging Face endpoint that knows no models: Generate must report the model
// as skipped with the fetch error, and VulnScan must flag each component as
// failed instead of clean.
func TestHFFailuresAreReported(t *testing.T) {
	srv := httptest.NewServer(http.NotFoundHandler())
	defer srv.Close()
	hf := HFOptions{BaseURL: srv.URL, TimeoutSeconds: 5}

	g, err := Generate(GenerateRequest{HFOptions: hf, ModelIDs: []string{"org/missing@main"}}, nil)
	if err != nil {
		t.Fatal(err)
	}
	if len(g.BOMs) != 0 || len(g.Skipped) != 1 || g.Skipped[0].ModelRef != "org/missing@main" ||
		!strings.Contains(g.Skipped[0].Reason, "not found") {
		t.Fatalf("unexpected generate result %+v", g)
	}

	v, err := VulnScan(VulnScanRequest{HFOptions: hf, BOM: dummyAIBOM(t)})
	if err != nil {
		t.Fatal(err)
	}
	if len(v.Components) == 0 {
		t.Fatal("dummy BOM should have components to scan")
	}
	for _, c := range v.Components {
		if c.Error == "" {
			t.Fatalf("component %s: expected a scan error, got %+v", c.ModelID, c)
		}
	}
}
