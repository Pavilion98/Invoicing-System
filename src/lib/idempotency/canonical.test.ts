import { describe, expect, it } from "vitest";
import {
  canonicalizePathname,
  hashCanonicalPayload,
  isValidIdempotencyKey,
} from "@/lib/idempotency/canonical";

describe("idempotency canonicalization", () => {
  it("rejects missing, short, and long keys", () => {
    expect(isValidIdempotencyKey(null)).toBe(false);
    expect(isValidIdempotencyKey("short")).toBe(false);
    expect(isValidIdempotencyKey("a".repeat(65))).toBe(false);
    expect(isValidIdempotencyKey("a".repeat(16))).toBe(true);
    expect(isValidIdempotencyKey("550e8400-e29b-41d4-a716-446655440000")).toBe(
      true,
    );
  });

  it("stores the concrete path and excludes the query string", () => {
    expect(
      canonicalizePathname(
        "/api/v1/invoices/550E8400-E29B-41D4-A716-446655440000/resend?foo=1",
      ),
    ).toBe("/api/v1/invoices/550e8400-e29b-41d4-a716-446655440000/resend");
  });

  it("does not lowercase arbitrary path segments", () => {
    expect(canonicalizePathname("/api/v1/Clients")).toBe("/api/v1/Clients");
  });

  it("hashes canonical payloads independently of key order", () => {
    expect(hashCanonicalPayload({ b: 1, a: 2 })).toBe(
      hashCanonicalPayload({ a: 2, b: 1 }),
    );
  });
});
