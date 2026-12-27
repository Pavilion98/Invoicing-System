import { describe, expect, it } from "vitest";
import {
  badRequest,
  created,
  handleError,
  jsonData,
  jsonError,
  ok,
  unprocessable,
  zodUnprocessable,
} from "@/lib/http";
import { UnprocessableError } from "@/types/errors";
import { z } from "zod";

describe("HTTP envelopes", () => {
  it("wraps a single resource in { data }", async () => {
    const response = ok({ id: "1" });
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ data: { id: "1" } });
  });

  it("returns 201 for created resources", async () => {
    const response = created({ id: "1" });
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ data: { id: "1" } });
  });

  it("uses the contract error envelope", async () => {
    const response = jsonError(400, "BAD_REQUEST", "Malformed JSON body", [
      { field: "body", issue: "Invalid JSON body" },
    ]);
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "BAD_REQUEST",
        message: "Malformed JSON body",
        details: [{ field: "body", issue: "Invalid JSON body" }],
      },
    });
  });

  it("maps Zod field failures to 422", async () => {
    const parsed = z.object({ email: z.email() }).safeParse({ email: "nope" });
    expect(parsed.success).toBe(false);
    if (parsed.success) {
      return;
    }
    const response = zodUnprocessable(parsed.error.issues);
    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.details.length).toBeGreaterThan(0);
  });

  it("maps AppError subclasses through handleError", async () => {
    const response = handleError(
      new UnprocessableError("Email already in use", "EMAIL_ALREADY_IN_USE"),
      "fallback",
    );
    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "EMAIL_ALREADY_IN_USE" },
    });
  });

  it("does not convert unknown errors into email conflicts", async () => {
    const response = handleError(new Error("boom"), "Failed");
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(body)).not.toContain("Email already in use");
  });

  it("exposes 400 and 422 helpers", () => {
    expect(badRequest("bad").status).toBe(400);
    expect(unprocessable("invalid").status).toBe(422);
    expect(jsonData([]).status).toBe(200);
  });
});
