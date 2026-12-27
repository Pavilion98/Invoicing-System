type LogLevel = "info" | "error";

export type LogFields = {
  requestId?: string;
  operationId?: string;
  method?: string;
  pathname?: string;
  status?: number;
  keyHashPrefix?: string;
  message?: string;
  [key: string]: unknown;
};

const REDACTED_KEYS = new Set([
  "cookie",
  "authorization",
  "idempotency-key",
  "idempotencykey",
  "accesstoken",
  "access_token",
  "sessiontoken",
  "session_token",
  "resettoken",
  "reset_token",
  "password",
  "body",
  "url",
  "href",
  "pdf",
]);

function redact(value: unknown, key?: string): unknown {
  if (key && REDACTED_KEYS.has(key.toLowerCase())) {
    return "[redacted]";
  }

  if (Array.isArray(value)) {
    return value.map((item) => redact(item));
  }

  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).map(
      ([entryKey, entryValue]) => [entryKey, redact(entryValue, entryKey)],
    );
    return Object.fromEntries(entries);
  }

  return value;
}

function write(level: LogLevel, fields: LogFields) {
  const payload = {
    level,
    time: new Date().toISOString(),
    ...(redact(fields) as LogFields),
  };

  const line = JSON.stringify(payload);
  if (level === "error") {
    console.error(line);
    return;
  }
  console.info(line);
}

export const logger = {
  info(fields: LogFields) {
    write("info", fields);
  },
  error(fields: LogFields) {
    write("error", fields);
  },
};

export function createRequestId(): string {
  return crypto.randomUUID();
}
