import { describe, expect, it } from "vitest";
import { isLockTimeoutError } from "@/lib/idempotency/pg-errors";

describe("isLockTimeoutError", () => {
  it("matches SQLSTATE 55P03 on adapter-shaped errors", () => {
    expect(
      isLockTimeoutError({
        originalCode: "55P03",
        kind: "postgres",
        code: "55P03",
      }),
    ).toBe(true);
  });

  it("does not match statement timeout or generic Prisma codes", () => {
    expect(isLockTimeoutError({ code: "P2010", message: "Raw query failed" })).toBe(
      false,
    );
    expect(isLockTimeoutError({ originalCode: "57014", code: "57014" })).toBe(
      false,
    );
    expect(isLockTimeoutError({ code: "P2002" })).toBe(false);
  });
});
