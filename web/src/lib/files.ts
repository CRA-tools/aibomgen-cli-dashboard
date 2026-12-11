import type { BOMFile } from "@/lib/types";

export async function readBOM(file: File): Promise<BOMFile> {
  return { name: file.name, content: await file.text() };
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const mime = (name: string) => (name.endsWith(".xml") ? "application/xml" : "application/json");

export function downloadFile(f: BOMFile) {
  save(new Blob([f.content], { type: mime(f.name) }), f.name);
}

/** One file downloads as-is; several are zipped. */
export async function downloadFiles(files: BOMFile[], zipName: string) {
  if (files.length === 1) return downloadFile(files[0]);
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const f of files) zip.file(f.name, f.content);
  save(await zip.generateAsync({ type: "blob" }), zipName);
}

/** Identifies a picked file, to tell when a shown result came from a different file. */
export const fileKey = (files: File[]) => files.map((f) => `${f.name}:${f.size}:${f.lastModified}`).join("|");
