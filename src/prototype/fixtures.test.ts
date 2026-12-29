import { describe, expect, it } from "vitest";
import { createHappyStore } from "@/prototype/fixtures/base";
import { BOUNDARY_VALUES, LIMITS } from "@/prototype/fixtures/limits";
import { createScenarioStore, INVALID_BOUNDARY_SAMPLES } from "@/prototype/fixtures/scenarios";

describe("prototype fixtures", () => {
  it("keeps happy-path data valid and separate from invalid samples", () => {
    const happy = createHappyStore();
    expect(happy.clients.length).toBeGreaterThan(1);
    expect(happy.clients[0].contactName.length).toBeLessThanOrEqual(LIMITS.contactNameMax);
    expect(INVALID_BOUNDARY_SAMPLES.contactName.length).toBe(LIMITS.contactNameMax + 1);
    expect(happy.invoices[0].lineItems[0].quantity).toMatch(/^[0-9]+(\.[0-9]{1,6})?$/);
  });

  it("covers required edge scenarios", () => {
    expect(createScenarioStore("empty").clients).toHaveLength(0);
    expect(createScenarioStore("single").clients).toHaveLength(1);
    expect(createScenarioStore("large-500").clients).toHaveLength(500);
    expect(createScenarioStore("arabic").clients.some((client) => /[\u0600-\u06FF]/.test(client.contactName))).toBe(true);
    expect(createScenarioStore("long-strings").clients[0].contactName).toHaveLength(200);
    expect(createScenarioStore("nulls").settings.logo).toBeNull();
    expect(createScenarioStore("orphans").invoices.some((invoice) => invoice.clientId.endsWith("999999999999"))).toBe(true);
    expect(createScenarioStore("numeric-minmax").clients[0].defaultPaymentTermsDays).toBe(0);
    expect(createScenarioStore("dates-extremes").invoices[0].issueDate).toBe(BOUNDARY_VALUES.leapDayValid);
    expect(BOUNDARY_VALUES.leapDayInvalid).toBe("2025-02-29");
    expect(BOUNDARY_VALUES.pageSizeInvalid).toBe(101);
    expect(BOUNDARY_VALUES.logoInvalidBytes).toBe(LIMITS.logoMaxBytes + 1);
  });
});
