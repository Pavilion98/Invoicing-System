import { sha256Hex } from "@/lib/crypto/hash";

const UUID_SEGMENT =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export const IDEMPOTENCY_KEY_PATTERN = /^[!-~]{16,64}$/;

export function canonicalizeJson(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeJson(item));
  }

  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.keys(record)
      .sort()
      .reduce<Record<string, unknown>>((sorted, key) => {
        sorted[key] = canonicalizeJson(record[key]);
        return sorted;
      }, {});
  }

  return value;
}

export function hashCanonicalPayload(payload: unknown): string {
  const canonical = payload === undefined ? {} : canonicalizeJson(payload);
  return sha256Hex(JSON.stringify(canonical));
}

export function canonicalizePathname(pathname: string): string {
  const withoutQuery = pathname.split("?")[0]?.split("#")[0] ?? pathname;
  const trimmed =
    withoutQuery.length > 1 && withoutQuery.endsWith("/")
      ? withoutQuery.slice(0, -1)
      : withoutQuery;

  return trimmed
    .split("/")
    .map((segment) => (UUID_SEGMENT.test(segment) ? segment.toLowerCase() : segment))
    .join("/");
}

export function hashIdempotencyKey(rawKey: string): string {
  return sha256Hex(rawKey);
}

export function isValidIdempotencyKey(rawKey: string | null): rawKey is string {
  return typeof rawKey === "string" && IDEMPOTENCY_KEY_PATTERN.test(rawKey);
}
