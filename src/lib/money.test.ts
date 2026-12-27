import { describe, expect, it } from "vitest";
import { formatCents, lineTotalCents, parseMoneyToCents, vatCents } from "@/lib/money";

describe("money", () => {
  it("parses and formats decimal strings without floating point", () => {
    expect(parseMoneyToCents("125.00")).toBe(12500n);
    expect(formatCents(12500n)).toBe("125.00");
  });

  it("rounds line totals and VAT half-up", () => {
    expect(lineTotalCents("1.5", 100n)).toBe(150n);
    expect(lineTotalCents("0.333333", 100n)).toBe(33n);
    expect(vatCents(10000n, true)).toBe(1100n);
    expect(vatCents(1n, true)).toBe(0n);
    expect(vatCents(5n, true)).toBe(1n);
  });
});
