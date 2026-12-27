import { Prisma } from "../../generated/prisma/client";
import type { Prisma as PrismaTypes } from "../../generated/prisma/client";

export type IdempotencyRow = {
  id: string;
  key_hash: string;
  http_method: string;
  request_path: string;
  request_hash: string;
  status: "processing" | "completed";
  response_status: number | null;
  response_body: PrismaTypes.JsonValue | null;
  created_at: Date;
  expires_at: Date | null;
  expired: boolean;
};

type Tx = PrismaTypes.TransactionClient;

export class IdempotencyRepository {
  static async setLockTimeout(tx: Tx, timeout = "2s") {
    await tx.$executeRaw`SELECT set_config('lock_timeout', ${timeout}, true)`;
  }

  static async insertProcessing(
    tx: Tx,
    input: {
      keyHash: string;
      httpMethod: string;
      requestPath: string;
      requestHash: string;
    },
  ): Promise<IdempotencyRow | null> {
    const rows = await tx.$queryRaw<IdempotencyRow[]>`
      INSERT INTO idempotency_records (
        id,
        key_hash,
        http_method,
        request_path,
        request_hash,
        status,
        response_status,
        response_body,
        created_at,
        expires_at
      )
      VALUES (
        gen_random_uuid(),
        ${input.keyHash},
        ${input.httpMethod},
        ${input.requestPath},
        ${input.requestHash},
        'processing'::idempotency_record_status,
        NULL,
        NULL,
        clock_timestamp(),
        NULL
      )
      ON CONFLICT (key_hash, http_method, request_path) DO NOTHING
      RETURNING
        id,
        key_hash,
        http_method,
        request_path,
        request_hash,
        status,
        response_status,
        response_body,
        created_at,
        expires_at,
        false AS expired
    `;

    return rows[0] ?? null;
  }

  static async selectForUpdate(
    tx: Tx,
    input: { keyHash: string; httpMethod: string; requestPath: string },
  ): Promise<IdempotencyRow | null> {
    const rows = await tx.$queryRaw<IdempotencyRow[]>`
      SELECT
        id,
        key_hash,
        http_method,
        request_path,
        request_hash,
        status,
        response_status,
        response_body,
        created_at,
        expires_at,
        (
          status = 'completed'::idempotency_record_status
          AND expires_at IS NOT NULL
          AND expires_at < clock_timestamp()
        ) AS expired
      FROM idempotency_records
      WHERE key_hash = ${input.keyHash}
        AND http_method = ${input.httpMethod}
        AND request_path = ${input.requestPath}
      FOR UPDATE
    `;

    return rows[0] ?? null;
  }

  static async complete(
    tx: Tx,
    input: {
      id: string;
      responseStatus: number;
      responseBody: PrismaTypes.InputJsonValue;
    },
  ): Promise<IdempotencyRow> {
    const rows = await tx.$queryRaw<IdempotencyRow[]>`
      UPDATE idempotency_records
      SET
        status = 'completed'::idempotency_record_status,
        response_status = ${input.responseStatus},
        response_body = ${JSON.stringify(input.responseBody)}::jsonb,
        expires_at = clock_timestamp() + INTERVAL '24 hours'
      WHERE id = ${input.id}::uuid
      RETURNING
        id,
        key_hash,
        http_method,
        request_path,
        request_hash,
        status,
        response_status,
        response_body,
        created_at,
        expires_at,
        false AS expired
    `;

    const row = rows[0];
    if (!row) {
      throw new Error("Failed to complete idempotency record");
    }
    return row;
  }

  static async deleteExpiredById(tx: Tx, id: string): Promise<string | null> {
    const rows = await tx.$queryRaw<Array<{ id: string }>>`
      DELETE FROM idempotency_records
      WHERE id = ${id}::uuid
        AND status = 'completed'::idempotency_record_status
        AND expires_at IS NOT NULL
        AND expires_at < clock_timestamp()
      RETURNING id
    `;

    return rows[0]?.id ?? null;
  }

  static async deleteExpired(tx: Tx | PrismaTypes.TransactionClient) {
    await tx.$executeRaw`
      DELETE FROM idempotency_records
      WHERE expires_at IS NOT NULL
        AND expires_at < clock_timestamp()
    `;
  }
}

export { Prisma };
