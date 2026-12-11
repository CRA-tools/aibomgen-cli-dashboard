import { describe, expect, test } from "vitest";
import { q, generateCmd, validateCmd, mergeCmd, vulnScanCmd, completenessCmd } from "./cli";

test("q quotes only when the shell needs it", () => {
  expect(q("a b's.json")).toBe(`'a b'\\''s.json'`);
  expect(q("org/m@main")).toBe("org/m@main");
});

describe("generateCmd", () => {
  test("defaults add no flags", () => {
    expect(generateCmd(["a/b", "c/d@v1"], true, { format: "json", spec: "" }, { hf_timeout: 10, hf_base_url: "" })).toBe(
      "aibomgen-cli generate -m a/b -m c/d@v1",
    );
  });
  test("every option maps to its flag, and the token is never shown", () => {
    expect(
      generateCmd(["a/b"], false, { format: "xml", spec: "1.6" }, { hf_token: "secret", hf_timeout: 30, hf_base_url: "https://x" }),
    ).toBe("aibomgen-cli generate -m a/b -f xml --spec 1.6 --no-security-scan --hf-base-url https://x --hf-timeout 30");
  });
});

test("validateCmd", () => {
  expect(validateCmd("x.json", true, "high", 80)).toBe("aibomgen-cli validate x.json --strict --fail-severity high --min-score 0.8");
  expect(validateCmd("x.json", false, "high", 0)).toBe("aibomgen-cli validate x.json");
});

test("mergeCmd", () => {
  expect(mergeCmd("s.json", ["a.json", "b.json"], false, { format: "xml", spec: "" })).toBe(
    "aibomgen-cli merge --sbom s.json --aibom a.json --aibom b.json -o merged.cdx.xml --no-deduplicate",
  );
});

test("vulnScanCmd", () => {
  expect(vulnScanCmd("a.json", true, { format: "json", spec: "1.6" }, {})).toBe("aibomgen-cli vuln-scan a.json --enrich --yes --spec 1.6");
  expect(vulnScanCmd("a.cdx.json", true, { format: "xml", spec: "" }, {}, "a.cdx.xml")).toBe(
    "aibomgen-cli vuln-scan a.cdx.json --enrich --yes -o a.cdx.xml",
  );
  expect(vulnScanCmd("a.cdx.json", true, { format: "json", spec: "" }, {}, "a.cdx.json")).toBe(
    "aibomgen-cli vuln-scan a.cdx.json --enrich --yes",
  );
});

test("completenessCmd", () => {
  expect(completenessCmd("a.json")).toBe("aibomgen-cli completeness a.json");
});
