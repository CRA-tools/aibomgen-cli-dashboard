package core

import (
	"encoding/json"
	"fmt"
	"runtime/debug"
)

const cliModule = "github.com/idlab-discover/aibomgen-cli"

// Info describes the engine build.
type Info struct {
	AIBOMGenVersion string `json:"aibomgen_version"`
	GoVersion       string `json:"go_version"`
}

// Version reports the linked aibomgen-cli module version.
func Version() Info {
	info := Info{AIBOMGenVersion: "unknown"}
	if bi, ok := debug.ReadBuildInfo(); ok {
		info.GoVersion = bi.GoVersion
		for _, m := range bi.Deps {
			if m.Path == cliModule {
				info.AIBOMGenVersion = m.Version
				if m.Replace != nil && m.Replace.Version != "" {
					info.AIBOMGenVersion = m.Replace.Version
				}
			}
		}
	}
	return info
}

// BOMRequest is the request for operations that take a single BOM.
type BOMRequest struct {
	BOM string `json:"bom"`
}

// Call dispatches a JSON request to an operation and returns the JSON result.
// It is the single entry point used by the WebAssembly bridge.
func Call(op string, req []byte, onProgress func(Progress)) ([]byte, error) {
	var (
		res any
		err error
	)
	switch op {
	case "version":
		res = Version()
	case "generate":
		var r GenerateRequest
		if err = json.Unmarshal(req, &r); err == nil {
			res, err = Generate(r, onProgress)
		}
	case "completeness":
		var r BOMRequest
		if err = json.Unmarshal(req, &r); err == nil {
			res, err = Completeness([]byte(r.BOM))
		}
	case "validate":
		var r struct {
			BOMRequest
			ValidateOptions
		}
		if err = json.Unmarshal(req, &r); err == nil {
			res = Validate([]byte(r.BOM), r.ValidateOptions)
		}
	case "merge":
		var r MergeRequest
		if err = json.Unmarshal(req, &r); err == nil {
			res, err = Merge(r)
		}
	case "vulnscan":
		var r VulnScanRequest
		if err = json.Unmarshal(req, &r); err == nil {
			res, err = VulnScan(r)
		}
	default:
		return nil, fmt.Errorf("unknown operation %q", op)
	}
	if err != nil {
		return nil, err
	}
	return json.Marshal(res)
}
