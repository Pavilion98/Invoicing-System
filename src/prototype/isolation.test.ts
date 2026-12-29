import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOTS = ["src/prototype", "src/app/prototype"];
const FORBIDDEN = [
  /\bfetch\s*\(/,
  /\baxios\b/,
  /\/api\/v1/,
  /\/api\//,
  /@prisma/,
  /prisma/,
  /DATABASE_URL/,
  /nodemailer/,
  /haddad_session/,
  /process\.env/,
  /from "@\/lib\/db"/,
  /from "@\/repository\//,
  /from "@\/services\//,
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

describe("prototype isolation", () => {
  it("does not call the backend, Prisma, auth cookies, or environment variables", () => {
    const files = ROOTS.flatMap((root) => walk(root)).filter((file) => /\.(ts|tsx|css)$/.test(file));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      if (file.endsWith(".test.ts")) continue;
      const source = readFileSync(file, "utf8");
      for (const pattern of FORBIDDEN) {
        expect(source, `${file} matched ${pattern}`).not.toMatch(pattern);
      }
    }
  });
});
