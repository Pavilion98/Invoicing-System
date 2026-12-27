import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

export function storageRoot(): string {
  return path.resolve(process.env.FILE_STORAGE_ROOT ?? "storage");
}

export async function storePrivateFile(
  key: string,
  bytes: Buffer,
): Promise<{ key: string; sha256: string; sizeBytes: number }> {
  const root = storageRoot();
  const fullPath = path.join(root, key);
  if (!fullPath.startsWith(root)) {
    throw new Error("Invalid storage key");
  }
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, bytes);
  return {
    key,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    sizeBytes: bytes.length,
  };
}

export async function readPrivateFile(key: string): Promise<Buffer> {
  const root = storageRoot();
  const fullPath = path.join(root, key);
  if (!fullPath.startsWith(root)) {
    throw new Error("Invalid storage key");
  }
  return readFile(fullPath);
}
