const LOCK_TIMEOUT_SQLSTATE = "55P03";

function readString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function collectSqlStates(error: unknown, seen = new Set<unknown>()): string[] {
  if (!error || typeof error !== "object" || seen.has(error)) {
    return [];
  }

  seen.add(error);
  const record = error as Record<string, unknown>;
  const states: string[] = [];

  const originalCode = readString(record.originalCode);
  if (originalCode) {
    states.push(originalCode);
  }

  const code = readString(record.code);
  if (code && /^[0-9A-Z]{5}$/.test(code)) {
    states.push(code);
  }

  if (record.kind === "postgres") {
    const postgresCode = readString(record.code);
    if (postgresCode) {
      states.push(postgresCode);
    }
  }

  if (record.meta && typeof record.meta === "object") {
    states.push(...collectSqlStates(record.meta, seen));
  }

  if (record.cause) {
    states.push(...collectSqlStates(record.cause, seen));
  }

  if (record.driverAdapterError) {
    states.push(...collectSqlStates(record.driverAdapterError, seen));
  }

  return states;
}

export function extractSqlState(error: unknown): string | undefined {
  return collectSqlStates(error).find((state) => /^[0-9A-Z]{5}$/.test(state));
}

export function isLockTimeoutError(error: unknown): boolean {
  return collectSqlStates(error).includes(LOCK_TIMEOUT_SQLSTATE);
}
