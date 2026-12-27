import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("legacy Clients routes", () => {
  it("does not keep /api/clients handlers after the /api/v1 move", () => {
    const root = process.cwd();
    expect(existsSync(path.join(root, "src/app/api/clients/route.ts"))).toBe(
      false,
    );
    expect(existsSync(path.join(root, "src/app/api/clients/[id]/route.ts"))).toBe(
      false,
    );
    expect(existsSync(path.join(root, "src/app/api/v1/clients/route.ts"))).toBe(
      true,
    );
  });
});
