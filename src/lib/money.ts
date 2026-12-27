const MONEY_PATTERN = /^[0-9]{1,12}\.[0-9]{2}$/;
const QUANTITY_PATTERN = /^[0-9]+(\.[0-9]{1,6})?$/;

export function parseMoneyToCents(value: string): bigint {
  if (!MONEY_PATTERN.test(value)) {
    throw new Error("Invalid money string");
  }
  const [dollars, cents] = value.split(".");
  return BigInt(dollars) * 100n + BigInt(cents);
}

export function formatCents(cents: bigint): string {
  const negative = cents < 0n;
  const absolute = negative ? -cents : cents;
  const dollars = absolute / 100n;
  const remainder = absolute % 100n;
  const formatted = `${dollars.toString()}.${remainder.toString().padStart(2, "0")}`;
  return negative ? `-${formatted}` : formatted;
}

export function isMoneyString(value: string): boolean {
  return MONEY_PATTERN.test(value);
}

export function isQuantityString(value: string): boolean {
  return QUANTITY_PATTERN.test(value) && Number(value) > 0;
}

function roundHalfUp(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder * 2n >= denominator) {
    return quotient + 1n;
  }
  return quotient;
}

export function lineTotalCents(quantity: string, unitPriceCents: bigint): bigint {
  const [whole, fraction = ""] = quantity.split(".");
  const scale = 1_000_000n;
  const quantityMicros =
    BigInt(whole) * scale + BigInt(fraction.padEnd(6, "0") || "0");
  return roundHalfUp(quantityMicros * unitPriceCents, scale);
}

export function vatCents(subtotalCents: bigint, vatEnabled: boolean): bigint {
  if (!vatEnabled) {
    return 0n;
  }
  return roundHalfUp(subtotalCents * 1100n, 10000n);
}
