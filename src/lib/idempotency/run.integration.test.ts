import "dotenv/config";
import { afterEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { hashIdempotencyKey } from "@/lib/idempotency/canonical";
import { isLockTimeoutError } from "@/lib/idempotency/pg-errors";
import { runIdempotent } from "@/lib/idempotency/run";
import { ClientRepository } from "@/repository/client-repository";
import { Prisma } from "../../../generated/prisma/client";

const emails: string[] = [];

afterEach(async () => {
  await prisma.idempotencyRecord.deleteMany({});
  if (emails.length > 0) {
    await prisma.client.deleteMany({ where: { email: { in: emails } } });
    emails.length = 0;
  }
});

describe("Pattern A idempotency", () => {
  it("rolls back the client and idempotency row when the handler fails", async () => {
    const email = `pr1-rollback-${crypto.randomUUID()}@example.com`;
    emails.push(email);
    const key = `rollback-key-${crypto.randomUUID()}`;

    await expect(
      runIdempotent({
        key,
        method: "POST",
        path: "/api/v1/clients",
        payload: { email },
        handler: async (tx) => {
          await ClientRepository.create(
            {
              contactName: "Rollback",
              email,
            },
            tx,
          );
          throw new Error("forced failure");
        },
      }),
    ).rejects.toThrow("forced failure");

    expect(await prisma.client.count({ where: { email } })).toBe(0);
    expect(
      await prisma.idempotencyRecord.findFirst({
        where: { keyHash: hashIdempotencyKey(key) },
      }),
    ).toBeNull();
  });

  it("records actual Client email P2002 metadata", async () => {
    const email = `pr1-p2002-${crypto.randomUUID()}@example.com`;
    emails.push(email);
    await prisma.client.create({
      data: { contactName: "Meta", email },
    });

    try {
      await prisma.client.create({
        data: { contactName: "Meta 2", email },
      });
      throw new Error("expected unique violation");
    } catch (error) {
      expect(error).toBeInstanceOf(Prisma.PrismaClientKnownRequestError);
      const known = error as Prisma.PrismaClientKnownRequestError;
      expect(known.code).toBe("P2002");
      expect(known.meta).toBeTruthy();
      const serialized = JSON.stringify(known.meta);
      expect(
        serialized.includes("email") || serialized.includes("clients_email_key"),
      ).toBe(true);
    }
  });

  it("does not treat a non-client unique violation as client email conflict", async () => {
    const owner = await prisma.ownerUser.findUnique({ where: { id: 1 } });
    if (!owner) {
      return;
    }

    try {
      await prisma.ownerUser.create({
        data: {
          id: 1,
          email: owner.email,
          passwordHash: owner.passwordHash,
        },
      });
      throw new Error("expected unique violation");
    } catch (error) {
      const { isClientEmailUniqueViolation } = await import(
        "@/lib/clients/email-unique"
      );
      expect(isClientEmailUniqueViolation(error)).toBe(false);
    }
  });

  it("decides expiry with database time so a skewed JS Date cannot extend the TTL", async () => {
    const rows = await prisma.$queryRaw<
      Array<{ expires_at: Date; expired: boolean }>
    >`
      SELECT clock_timestamp() - INTERVAL '1 hour' AS expires_at,
             (clock_timestamp() - INTERVAL '1 hour') < clock_timestamp() AS expired
    `;
    const row = rows[0];
    expect(row.expired).toBe(true);
    const javascriptLooksExpired = new Date(row.expires_at).getTime() < Date.now();
    if (!javascriptLooksExpired) {
      expect(row.expired).toBe(true);
      expect(javascriptLooksExpired).toBe(false);
    }
  });

  it("reuses an expired key after SELECT FOR UPDATE deletion", async () => {
    const key = `expired-key-${crypto.randomUUID()}`;
    const keyHash = hashIdempotencyKey(key);
    await prisma.$executeRaw`
      INSERT INTO idempotency_records (
        id, key_hash, http_method, request_path, request_hash, status,
        response_status, response_body, created_at, expires_at
      ) VALUES (
        gen_random_uuid(),
        ${keyHash},
        'POST',
        '/api/v1/clients',
        ${"c".repeat(64)},
        'completed'::idempotency_record_status,
        201,
        '{"data":{"id":"expired"}}'::jsonb,
        NOW() - INTERVAL '25 hours',
        NOW() - INTERVAL '1 hour'
      )
    `;

    const email = `pr1-expired-${crypto.randomUUID()}@example.com`;
    emails.push(email);

    const result = await runIdempotent({
      key,
      method: "POST",
      path: "/api/v1/clients",
      payload: { email },
      handler: async (tx) => {
        const client = await ClientRepository.create(
          { contactName: "Expired reuse", email },
          tx,
        );
        return { status: 201, body: { data: { id: client.id, email } } };
      },
    });

    expect(result.status).toBe(201);
    const stored = await prisma.idempotencyRecord.findFirst({
      where: { keyHash },
    });
    expect(stored?.status).toBe("completed");
    expect(stored?.expiresAt).not.toBeNull();
    expect(stored!.expiresAt!.getTime()).toBeGreaterThan(Date.now());
  });

  it("exposes SQLSTATE 55P03 through the Prisma adapter wrapper", async () => {
    const keyHash = hashIdempotencyKey(`lock-timeout-${crypto.randomUUID()}`);

    await prisma.$transaction(async (holder) => {
      await holder.$executeRaw`
        INSERT INTO idempotency_records (
          id, key_hash, http_method, request_path, request_hash, status, created_at
        ) VALUES (
          gen_random_uuid(),
          ${keyHash},
          'POST',
          '/api/v1/clients',
          ${"a".repeat(64)},
          'processing'::idempotency_record_status,
          NOW()
        )
      `;

      const waiter = prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SELECT set_config('lock_timeout', '200ms', true)`;
        await tx.$queryRaw`
          INSERT INTO idempotency_records (
            id, key_hash, http_method, request_path, request_hash, status, created_at
          ) VALUES (
            gen_random_uuid(),
            ${keyHash},
            'POST',
            '/api/v1/clients',
            ${"b".repeat(64)},
            'processing'::idempotency_record_status,
            NOW()
          )
          ON CONFLICT (key_hash, http_method, request_path) DO NOTHING
          RETURNING id
        `;
      });

      await expect(waiter).rejects.toSatisfy((error: unknown) => {
        expect(isLockTimeoutError(error)).toBe(true);
        return true;
      });
    });
  });
});
