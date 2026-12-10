// Mirrors the JSON types in engine/core (Go). Keep in sync.

export type OutputFormat = "json" | "xml";
export interface Output { format: OutputFormat; spec: string }
export interface BOMFile { name: string; content: string }
export interface HFOptions { hf_token?: string; hf_base_url?: string; hf_timeout?: number }

export interface EngineInfo { aibomgen_version: string; go_version: string }

export interface Progress {
  type: string;
  model_id: string;
  message: string;
  index: number;
  total: number;
  datasets: number;
  error?: string;
}

export interface GenerateRequest extends HFOptions {
  model_ids: string[];
  no_security_scan: boolean;
  output: Output;
}
export interface GeneratedBOM { model_ref: string; model_name: string; file: BOMFile }
export interface GenerateResult { boms: GeneratedBOM[]; skipped: { model_ref: string; reason: string }[] }

export interface DatasetCompleteness {
  dataset_ref: string;
  score: number;
  passed: number;
  total: number;
  missing_required: string[];
  missing_optional: string[];
}
export interface CompletenessResult extends DatasetCompleteness {
  model_id: string;
  dataset_results: Record<string, DatasetCompleteness>;
}

export type Severity = "critical" | "high" | "medium" | "low" | "info";
export interface ValidateRequest { bom: string; strict: boolean; min_score: number; fail_severity: Severity }
export interface DatasetValidate {
  dataset_ref: string;
  completeness_score: number;
  missing_required: string[];
  missing_optional: string[];
  errors: string[];
  warnings: string[];
}
export interface ValidateResult {
  model_id: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
  completeness_score: number;
  missing_required: string[];
  missing_optional: string[];
  dataset_results: Record<string, DatasetValidate>;
  decoded: boolean;
  schema_violations: string[];
  schema_skipped?: string;
  duplicate_refs: string[];
  dangling_refs: string[];
}

export interface MergeRequest { sbom: BOMFile; aiboms: BOMFile[]; no_deduplicate: boolean; output: Output }
export interface MergeResult {
  file: BOMFile;
  sbom_component_count: number;
  aibom_component_count: number;
  duplicates_removed: number;
  vulnerability_count: number;
  sbom_components: string[];
  model_components: string[];
  dataset_components: string[];
  metadata_component: string;
}

export interface VulnScanRequest extends HFOptions { bom: string; name: string; enrich: boolean; output: Output }
export interface Finding { id: string; source?: string; severity: string; description?: string }
export interface ScannedFile { path: string; status: string }
export interface ComponentScan {
  component_ref: string;
  model_id: string;
  vulnerabilities: Finding[];
  files: ScannedFile[];
  error?: string;
}
export interface VulnScanResult { components: ComponentScan[]; total_vulnerabilities: number; enriched?: BOMFile }
