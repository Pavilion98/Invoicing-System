import { describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";

describe("logger redaction", () => {
  it("does not write raw idempotency keys, tokens, bodies, or full URLs", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => undefined);

    logger.info({
      pathname: "/api/v1/clients",
      url: "http://localhost/api/v1/clients?accessToken=secret-token",
      body: { email: "owner@example.com" },
      cookie: "haddad_session=raw-session",
      "Idempotency-Key": "raw-idempotency-key-value",
      accessToken: "pdf-access-token",
      password: "secret",
    });

    const line = String(spy.mock.calls[0]?.[0] ?? "");
    expect(line).toContain("/api/v1/clients");
    expect(line).not.toContain("raw-idempotency-key-value");
    expect(line).not.toContain("secret-token");
    expect(line).not.toContain("raw-session");
    expect(line).not.toContain("pdf-access-token");
    expect(line).not.toContain("owner@example.com");
    expect(line).not.toContain("http://localhost");

    spy.mockRestore();
  });
});
