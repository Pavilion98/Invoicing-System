import { describe, expect, it } from "vitest";
import { mapOperationalAlert } from "@/lib/alerts/map-operational-alert";

describe("mapOperationalAlert", () => {
  it("derives invoiceId from the related email attempt", () => {
    const mapped = mapOperationalAlert({
      id: "alert-1",
      emailAttemptId: "attempt-1",
      jobRunId: null,
      status: "open",
      message: "Email failed",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      dismissedAt: null,
      resolvedAt: null,
      emailAttempt: { invoiceId: "invoice-1" },
    });

    expect(mapped.invoiceId).toBe("invoice-1");
  });

  it("returns null invoiceId for job-only alerts", () => {
    const mapped = mapOperationalAlert({
      id: "alert-2",
      emailAttemptId: null,
      jobRunId: "job-1",
      status: "open",
      message: "Job failed",
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      dismissedAt: null,
      resolvedAt: null,
      emailAttempt: null,
    });

    expect(mapped.invoiceId).toBeNull();
  });
});
