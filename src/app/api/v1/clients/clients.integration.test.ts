import "dotenv/config";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as listClients, POST as createClient } from "@/app/api/v1/clients/route";
import {
  GET as getClient,
  PATCH as updateClient,
} from "@/app/api/v1/clients/[id]/route";
import { prisma } from "@/lib/db";
import { hashIdempotencyKey } from "@/lib/idempotency/canonical";
import { createOwnerSessionCookie } from "@/test/owner-session";

const createdEmails: string[] = [];
let sessionCookie = "";

beforeAll(async () => {
  sessionCookie = await createOwnerSessionCookie();
});

function uniqueEmail(label: string) {
  const email = `pr1-${label}-${crypto.randomUUID()}@example.com`;
  createdEmails.push(email);
  return email;
}

function jsonRequest(
  url: string,
  init: { method: string; body?: unknown; headers?: Record<string, string> },
) {
  return new NextRequest(url, {
    method: init.method,
    headers: {
      "content-type": "application/json",
      cookie: sessionCookie,
      ...init.headers,
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

afterEach(async () => {
  if (createdEmails.length === 0) {
    return;
  }
  await prisma.idempotencyRecord.deleteMany({});
  await prisma.client.deleteMany({
    where: { email: { in: createdEmails } },
  });
  createdEmails.length = 0;
});

describe("Clients /api/v1 routes", () => {
  it("lists clients with pagination and hides archived clients by default", async () => {
    const response = await listClients(
      new NextRequest("http://localhost/api/v1/clients?page=1&pageSize=25", {
        headers: { cookie: sessionCookie },
      }),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.pagination).toMatchObject({ page: 1, pageSize: 25 });
    expect(body.data.every((client: { isArchived: boolean }) => !client.isArchived)).toBe(
      true,
    );
  });

  it("returns 400 for malformed JSON", async () => {
    const response = await createClient(
      new NextRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": "malformed-json-key-01",
          cookie: sessionCookie,
        },
        body: "{",
      }),
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("MALFORMED_JSON");
  });

  it("returns 422 for field validation failures", async () => {
    const response = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": "field-validation-key1" },
        body: { contactName: "", email: "not-an-email" },
      }),
    );
    expect(response.status).toBe(422);
  });

  it("returns 400 for a missing or malformed Idempotency-Key", async () => {
    const missing = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        body: { contactName: "Ada", email: uniqueEmail("missing-key") },
      }),
    );
    expect(missing.status).toBe(400);

    const short = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": "short" },
        body: { contactName: "Ada", email: uniqueEmail("short-key") },
      }),
    );
    expect(short.status).toBe(400);
  });

  it("returns 400 for a malformed UUID path", async () => {
    const response = await getClient(
      new NextRequest("http://localhost/api/v1/clients/not-a-uuid", {
        headers: { cookie: sessionCookie },
      }),
      { params: Promise.resolve({ id: "not-a-uuid" }) },
    );
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("MALFORMED_UUID");
  });

  it("replays the same key and payload without creating a second client", async () => {
    const email = uniqueEmail("replay");
    const key = `replay-key-${crypto.randomUUID()}`;
    const payload = { contactName: "Replay Client", email };

    const first = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: payload,
      }),
    );
    const second = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: payload,
      }),
    );

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    const firstBody = await first.json();
    const secondBody = await second.json();
    expect(secondBody).toEqual(firstBody);

    const count = await prisma.client.count({ where: { email } });
    expect(count).toBe(1);

    const stored = await prisma.idempotencyRecord.findFirst({
      where: { keyHash: hashIdempotencyKey(key) },
    });
    expect(stored?.keyHash).toHaveLength(64);
    expect(stored?.keyHash).not.toBe(key);
    expect(stored?.status).toBe("completed");
    expect(stored?.expiresAt).not.toBeNull();
  });

  it("returns 409 IDEMPOTENCY_KEY_REUSED for the same key and a different payload", async () => {
    const key = `reuse-key-${crypto.randomUUID()}`;
    const firstEmail = uniqueEmail("reuse-a");
    const secondEmail = uniqueEmail("reuse-b");

    const first = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: { contactName: "First", email: firstEmail },
      }),
    );
    expect(first.status).toBe(201);

    const second = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: { contactName: "Second", email: secondEmail },
      }),
    );
    expect(second.status).toBe(409);
    const body = await second.json();
    expect(body.error.code).toBe("IDEMPOTENCY_KEY_REUSED");
    expect(await prisma.client.count({ where: { email: secondEmail } })).toBe(0);
  });

  it("creates only one client for concurrent requests with the same key", async () => {
    const email = uniqueEmail("concurrent");
    const key = `concurrent-key-${crypto.randomUUID()}`;
    const payload = { contactName: "Concurrent", email };

    const [first, second] = await Promise.all([
      createClient(
        jsonRequest("http://localhost/api/v1/clients", {
          method: "POST",
          headers: { "Idempotency-Key": key },
          body: payload,
        }),
      ),
      createClient(
        jsonRequest("http://localhost/api/v1/clients", {
          method: "POST",
          headers: { "Idempotency-Key": key },
          body: payload,
        }),
      ),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 201]);
    expect(await prisma.client.count({ where: { email } })).toBe(1);
  });

  it("maps duplicate client email to 422 and does not keep an idempotency row", async () => {
    const email = uniqueEmail("dup");
    const first = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": `dup-first-${crypto.randomUUID()}` },
        body: { contactName: "Dup", email },
      }),
    );
    expect(first.status).toBe(201);

    const duplicateKey = `dup-second-${crypto.randomUUID()}`;
    const second = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": duplicateKey },
        body: { contactName: "Dup 2", email },
      }),
    );
    expect(second.status).toBe(422);
    const body = await second.json();
    expect(body.error.code).toBe("EMAIL_ALREADY_IN_USE");
    expect(
      await prisma.idempotencyRecord.findFirst({
        where: { keyHash: hashIdempotencyKey(duplicateKey) },
      }),
    ).toBeNull();
  });

  it("gets and patches a client with { data } envelopes", async () => {
    const email = uniqueEmail("get-patch");
    const created = await createClient(
      jsonRequest("http://localhost/api/v1/clients", {
        method: "POST",
        headers: { "Idempotency-Key": `get-patch-${crypto.randomUUID()}` },
        body: { contactName: "Patch Me", email },
      }),
    );
    const createdBody = await created.json();
    const id = createdBody.data.id as string;

    const fetched = await getClient(
      new NextRequest(`http://localhost/api/v1/clients/${id}`, {
        headers: { cookie: sessionCookie },
      }),
      { params: Promise.resolve({ id }) },
    );
    expect(fetched.status).toBe(200);
    await expect(fetched.json()).resolves.toMatchObject({
      data: { id, email },
    });

    const patched = await updateClient(
      jsonRequest(`http://localhost/api/v1/clients/${id}`, {
        method: "PATCH",
        body: { contactName: "Patched" },
      }),
      { params: Promise.resolve({ id }) },
    );
    expect(patched.status).toBe(200);
    await expect(patched.json()).resolves.toMatchObject({
      data: { contactName: "Patched" },
    });
  });
});
