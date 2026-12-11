import { afterEach, beforeEach, expect, test, vi } from "vitest";
import JSZip from "jszip";
import { downloadFile, downloadFiles, fileKey, readBOM } from "./files";

let saved: { name: string; blob: Blob }[];

beforeEach(() => {
  saved = [];
  let blob: Blob;
  URL.createObjectURL = vi.fn((b: Blob) => ((blob = b), "blob:x"));
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    saved.push({ name: this.download, blob });
  });
});
afterEach(() => vi.restoreAllMocks());

test("readBOM keeps name and text", async () => {
  expect(await readBOM(new File(["{}"], "a.cdx.json"))).toEqual({ name: "a.cdx.json", content: "{}" });
});

test("downloadFile picks the MIME type from the extension", () => {
  downloadFile({ name: "a.cdx.xml", content: "<bom/>" });
  downloadFile({ name: "a.cdx.json", content: "{}" });
  expect(saved.map((s) => [s.name, s.blob.type])).toEqual([
    ["a.cdx.xml", "application/xml"],
    ["a.cdx.json", "application/json"],
  ]);
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
});

test("downloadFiles saves one file as-is", async () => {
  await downloadFiles([{ name: "a.json", content: "{}" }], "all.zip");
  expect(saved.map((s) => s.name)).toEqual(["a.json"]);
});

test("downloadFiles zips several files", async () => {
  await downloadFiles([{ name: "a.json", content: "1" }, { name: "b.json", content: "2" }], "all.zip");
  expect(saved.map((s) => s.name)).toEqual(["all.zip"]);
  const zip = await JSZip.loadAsync(await saved[0].blob.arrayBuffer());
  expect(Object.keys(zip.files).sort()).toEqual(["a.json", "b.json"]);
  expect(await zip.file("b.json")!.async("string")).toBe("2");
});

test("fileKey changes when a file changes", () => {
  const a = new File(["1"], "a.json", { lastModified: 1 });
  expect(fileKey([a])).toBe(fileKey([new File(["1"], "a.json", { lastModified: 1 })]));
  expect(fileKey([a])).not.toBe(fileKey([new File(["12"], "a.json", { lastModified: 1 })]));
  expect(fileKey([a])).not.toBe(fileKey([new File(["1"], "a.json", { lastModified: 2 })]));
});
