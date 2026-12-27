import { prisma } from "@/lib/db";
import {
  canonicalizePathname,
  hashCanonicalPayload,
  hashIdempotencyKey,
} from "@/lib/idempotency/canonical";
import { isLockTimeoutError } from "@/lib/idempotency/pg-errors";
import { IdempotencyRepository } from "@/repository/idempotency-repository";
import { ConflictError } from "@/types/errors";
import type { Prisma } from "../../../generated/prisma/client";

export type IdempotentResult = {
  status: number;
  body: unknown;
};

export type IdempotentHandler = (
  tx: Prisma.TransactionClient,
) => Promise<IdempotentResult>;

const MAX_RESERVATION_ATTEMPTS = 3;
const LOCK_TIMEOUT = "2s";

function replayBody(value: Prisma.JsonValue | null): unknown {
  return value;
}

async function reserveOrReplay(
  tx: Prisma.TransactionClient,
  input: {
    keyHash: string;
    httpMethod: string;
    requestPath: string;
    requestHash: string;
  },
): Promise<
  | { kind: "owner"; id: string }
  | { kind: "replay"; result: IdempotentResult }
> {
  for (let attempt = 0; attempt < MAX_RESERVATION_ATTEMPTS; attempt += 1) {
    const inserted = await IdempotencyRepository.insertProcessing(tx, input);
    if (inserted) {
      return { kind: "owner", id: inserted.id };
    }

    const existing = await IdempotencyRepository.selectForUpdate(tx, input);
    if (!existing) {
      continue;
    }

    if (existing.status === "processing") {
      throw new ConflictError(
        "Idempotency key is already being processed",
        "IDEMPOTENCY_KEY_IN_PROGRESS",
      );
    }

    if (existing.expired) {
      const deletedId = await IdempotencyRepository.deleteExpiredById(
        tx,
        existing.id,
      );
      if (!deletedId) {
        continue;
      }
      continue;
    }

    if (existing.request_hash !== input.requestHash) {
      throw new ConflictError(
        "Idempotency key was reused with a different payload",
        "IDEMPOTENCY_KEY_REUSED",
      );
    }

    return {
      kind: "replay",
      result: {
        status: existing.response_status ?? 200,
        body: replayBody(existing.response_body),
      },
    };
  }

  throw new ConflictError(
    "Idempotency key is already being processed",
    "IDEMPOTENCY_KEY_IN_PROGRESS",
  );
}

export async function runIdempotent(input: {
  key: string;
  method: string;
  path: string;
  payload: unknown;
  handler: IdempotentHandler;
}): Promise<IdempotentResult> {
  const keyHash = hashIdempotencyKey(input.key);
  const requestPath = canonicalizePathname(input.path);
  const requestHash = hashCanonicalPayload(input.payload);
  const httpMethod = input.method.toUpperCase();

  try {
    return await prisma.$transaction(
      async (tx) => {
        await IdempotencyRepository.setLockTimeout(tx, LOCK_TIMEOUT);

        const reservation = await reserveOrReplay(tx, {
          keyHash,
          httpMethod,
          requestPath,
          requestHash,
        });

        if (reservation.kind === "replay") {
          return reservation.result;
        }

        const result = await input.handler(tx);
        if (result.status < 200 || result.status >= 300) {
          throw new Error("Idempotent handlers must return a 2xx result");
        }

        await IdempotencyRepository.complete(tx, {
          id: reservation.id,
          responseStatus: result.status,
          responseBody: result.body as Prisma.InputJsonValue,
        });

        return result;
      },
      {
        maxWait: 5000,
        timeout: 15000,
      },
    );
  } catch (error) {
    if (isLockTimeoutError(error)) {
      throw new ConflictError(
        "Idempotency key is already being processed",
        "IDEMPOTENCY_KEY_IN_PROGRESS",
      );
    }
    throw error;
  }
}
