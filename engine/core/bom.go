// Package core wraps the public aibomgen-cli v0.3.0 packages behind a small,
// byte/JSON-oriented API that the WebAssembly bridge (../main.go) exposes to
// the browser. Everything here is plain Go and is tested natively.
package core

import (
	"bytes"
	"fmt"
	"strings"

	cdx "github.com/CycloneDX/cyclonedx-go"
	"github.com/idlab-discover/aibomgen-cli/pkg/aibomgen/bomio"
)

// Output selects how a produced BOM is encoded.
type Output struct {
	// Format is "json" (default) or "xml".
	Format string `json:"format"`
	// Spec is a CycloneDX spec version such as "1.6"; empty keeps the BOM's own (1.7 for new BOMs).
	Spec string `json:"spec"`
}

// File is an encoded BOM ready to download.
type File struct {
	Name    string `json:"name"`
	Content string `json:"content"`
}

// DecodeBOM decodes a JSON or XML BOM, detected from the content like bomio.ReadBOM.
func DecodeBOM(data []byte) (*cdx.BOM, error) {
	if len(bytes.TrimSpace(data)) == 0 {
		return nil, fmt.Errorf("BOM file is empty")
	}
	bom := new(cdx.BOM)
	if err := cdx.NewBOMDecoder(bytes.NewReader(data), formatOf(data)).Decode(bom); err != nil {
		return nil, fmt.Errorf("decoding BOM: %w", err)
	}
	return bom, nil
}

func formatOf(data []byte) cdx.BOMFileFormat {
	if t := bytes.TrimLeft(data, " \t\r\n\uFEFF"); len(t) > 0 && t[0] == '<' {
		return cdx.BOMFileFormatXML
	}
	return cdx.BOMFileFormatJSON
}

// EncodeBOM encodes bom like bomio.WriteBOM does, but into memory.
func EncodeBOM(bom *cdx.BOM, out Output) (string, error) {
	fileFmt := cdx.BOMFileFormatJSON
	switch strings.ToLower(strings.TrimSpace(out.Format)) {
	case "", "json":
	case "xml":
		fileFmt = cdx.BOMFileFormatXML
	default:
		return "", fmt.Errorf("unsupported output format %q (expected json or xml)", out.Format)
	}

	var buf bytes.Buffer
	enc := cdx.NewBOMEncoder(&buf, fileFmt)
	enc.SetPretty(true)

	spec := strings.TrimSpace(out.Spec)
	if spec == "" {
		if err := enc.Encode(bom); err != nil {
			return "", fmt.Errorf("encoding BOM: %w", err)
		}
		return buf.String(), nil
	}
	sv, ok := bomio.ParseSpecVersion(spec)
	if !ok {
		return "", fmt.Errorf("unsupported CycloneDX spec version %q", spec)
	}
	if sv < cdx.SpecVersion1_6 {
		stripPre16Fields(bom)
	}
	if err := enc.EncodeVersion(bom, sv); err != nil {
		return "", fmt.Errorf("encoding BOM as CycloneDX %s: %w", spec, err)
	}
	return buf.String(), nil
}

// Extension returns the ".cdx.json" / ".cdx.xml" suffix for out.
func (o Output) Extension() string {
	if strings.EqualFold(strings.TrimSpace(o.Format), "xml") {
		return ".cdx.xml"
	}
	return ".cdx.json"
}

// stripPre16Fields removes fields introduced in spec 1.6 that cyclonedx-go leaves
// in place when encoding to an earlier version (cyclonedx-go#248, #57).
// Copied from the unexported helper in aibomgen-cli v0.3.0 pkg/aibomgen/bomio/io.go;
// drop it once upstream exposes an in-memory encoder.
func stripPre16Fields(bom *cdx.BOM) {
	if bom == nil {
		return
	}
	if bom.Metadata != nil {
		stripTags(bom.Metadata.Component)
		if bom.Metadata.Tools != nil && bom.Metadata.Tools.Components != nil {
			for i := range *bom.Metadata.Tools.Components {
				tool := &(*bom.Metadata.Tools.Components)[i]
				tool.Tags, tool.Manufacturer, tool.Authors = nil, nil, nil
			}
		}
	}
	if bom.Components != nil {
		for i := range *bom.Components {
			stripTags(&(*bom.Components)[i])
		}
	}
}

func stripTags(c *cdx.Component) {
	if c == nil {
		return
	}
	c.Tags = nil
	if c.Components != nil {
		for i := range *c.Components {
			stripTags(&(*c.Components)[i])
		}
	}
}

// sanitizeFileName keeps [A-Za-z0-9._-] and replaces every other rune with '_',
// matching aibomgen-cli's output file naming.
func sanitizeFileName(name string) string {
	var b strings.Builder
	for _, r := range name {
		switch {
		case r >= 'a' && r <= 'z', r >= 'A' && r <= 'Z', r >= '0' && r <= '9', r == '-', r == '_', r == '.':
			b.WriteRune(r)
		default:
			b.WriteByte('_')
		}
	}
	if b.Len() == 0 {
		return "model"
	}
	return b.String()
}

func keys[K ~string](in []K) []string {
	out := make([]string, len(in))
	for i, k := range in {
		out[i] = string(k)
	}
	return out
}
