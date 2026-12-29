import "dotenv/config";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as login } from "@/app/api/v1/auth/login/route";
import { POST as logout } from "@/app/api/v1/auth/logout/route";
import { GET as me } from "@/app/api/v1/auth/me/route";
import { POST as requestReset } from "@/app/api/v1/auth/password-reset-requests/route";
import { POST as completeReset } from "@/app/api/v1/auth/password-reset/route";
import { GET as listClients } from "@/app/api/v1/clients/route";
import { SESSION_COOKIE_NAME } from "@/constants/auth";
import { hashPassword } from "@/lib/auth/password";
import { hashOpaqueToken } from "@/lib/auth/tokens";
import { setEmailProviderForTests } from "@/lib/email/provider";
import { prisma } from "@/lib/db";
import {
  createOwnerSessionCookie,
  ensureTestOwnerPassword,
  TEST_OWNER_PASSWORD,
} from "@/test/owner-session";

function jsonRequest(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
) {
  return new NextRequest(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

beforeAll(async () => {
  await ensureTestOwnerPassword();
  await prisma.authRateLimit.deleteMany({});
});

afterEach(async () => {
  setEmailProviderForTests(null);
  await prisma.authRateLimit.deleteMany({});
  await prisma.ownerUser.update({
    where: { id: 1 },
    data: { isActive: true },
  });
  await ensureTestOwnerPassword();
});

describe("owner authentication", () => {
  it("logs in, sets a hashed session cookie, and returns the owner", async () => {
    const owner = await prisma.ownerUser.findUniqueOrThrow({ where: { id: 1 } });
    const response = await login(
      jsonRequest("http://localhost/api/v1/auth/login", {
        email: owner.email,
        password: TEST_OWNER_PASSWORD,
      }),
    );

    expect(response.status).toBe(200);
    const setCookie = response.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie.toLowerCase()).toContain("httponly");
    expect(setCookie.toLowerCase()).toContain("samesite=lax");

    const token = setCookie.split(";")[0]?.split("=")[1];
    expect(token).toBeTruthy();
    const stored = await prisma.authSession.findUnique({
      where: { sessionTokenHash: hashOpaqueToken(token!) },
    });
    expect(stored).not.toBeNull();
    expect(stored?.sessionTokenHash).not.toBe(token);

    const body = await response.json();
    expect(body.data.owner.email).toBe(owner.email);
    expect(body.data.sessionExpiresAt).toBeTruthy();
  });

  it("returns a generic 401 for invalid credentials", async () => {
    const owner = await prisma.ownerUser.findUniqueOrThrow({ where: { id: 1 } });
    const response = await login(
      jsonRequest("http://localhost/api/v1/auth/login", {
        email: owner.email,
        password: "wrong-password",
      }),
    );
    expect(response.status).toBe(401);
    const body = await response.json();
    expect(body.error.message).toBe("Invalid email or password");
  });

  it("rejects an inactive owner with the same generic 401", async () => {
    const owner = await prisma.ownerUser.findUniqueOrThrow({ where: { id: 1 } });
    await prisma.ownerUser.update({
      where: { id: 1 },
      data: { isActive: false },
    });
    const response = await login(
      jsonRequest("http://localhost/api/v1/auth/login", {
        email: owner.email,
        password: TEST_OWNER_PASSWORD,
      }),
    );
    expect(response.status).toBe(401);
  });

  it("rejects protected routes without a session", async () => {
    const response = await listClients(
      new NextRequest("http://localhost/api/v1/clients"),
    );
    expect(response.status).toBe(401);
  });

  it("returns the current owner and revokes the session on logout", async () => {
    const cookie = await createOwnerSessionCookie();
    const current = await me(
      new NextRequest("http://localhost/api/v1/auth/me", {
        headers: { cookie },
      }),
    );
    expect(current.status).toBe(200);

    const loggedOut = await logout(
      new NextRequest("http://localhost/api/v1/auth/logout", {
        method: "POST",
        headers: { cookie },
      }),
    );
    expect(loggedOut.status).toBe(204);

    const after = await me(
      new NextRequest("http://localhost/api/v1/auth/me", {
        headers: { cookie },
      }),
    );
    expect(after.status).toBe(401);
  });

  it("returns the same 202 reset response for known and unknown emails", async () => {
    const sent: string[] = [];
    setEmailProviderForTests({
      async send(input) {
        sent.push(input.to);
        return {
          outcome: "accepted",
          providerName: "test",
          providerMessageId: "test-1",
        };
      },
    });

    const owner = await prisma.ownerUser.findUniqueOrThrow({ where: { id: 1 } });
    const known = await requestReset(
      jsonRequest("http://localhost/api/v1/auth/password-reset-requests", {
        email: owner.email,
      }),
    );
    const unknown = await requestReset(
      jsonRequest("http://localhost/api/v1/auth/password-reset-requests", {
        email: "nobody@example.com",
      }),
    );

    expect(known.status).toBe(202);
    expect(unknown.status).toBe(202);
    await expect(known.json()).resolves.toEqual(await unknown.json());
    expect(sent).toEqual([owner.email]);
  });

  it("completes a password reset, revokes sessions, and rejects reuse", async () => {
    let resetToken = "";
    setEmailProviderForTests({
      async send(input) {
        const match = input.text.match(/token=([A-Za-z0-9_-]+)/);
        resetToken = match?.[1] ?? "";
        return {
          outcome: "accepted",
          providerName: "test",
          providerMessageId: "test-2",
        };
      },
    });

    const owner = await prisma.ownerUser.findUniqueOrThrow({ where: { id: 1 } });
    const cookie = await createOwnerSessionCookie();
    await requestReset(
      jsonRequest("http://localhost/api/v1/auth/password-reset-requests", {
        email: owner.email,
      }),
    );
    expect(resetToken.length).toBeGreaterThanOrEqual(32);

    const completed = await completeReset(
      jsonRequest("http://localhost/api/v1/auth/password-reset", {
        token: resetToken,
        newPassword: "new-owner-password",
      }),
    );
    expect(completed.status).toBe(204);

    const stale = await me(
      new NextRequest("http://localhost/api/v1/auth/me", {
        headers: { cookie },
      }),
    );
    expect(stale.status).toBe(401);

    const reused = await completeReset(
      jsonRequest("http://localhost/api/v1/auth/password-reset", {
        token: resetToken,
        newPassword: "another-password",
      }),
    );
    expect(reused.status).toBe(422);

    await prisma.ownerUser.update({
      where: { id: 1 },
      data: { passwordHash: await hashPassword(TEST_OWNER_PASSWORD) },
    });
  });

  it("rejects an inactive session using database time", async () => {
    const cookie = await createOwnerSessionCookie();
    const token = cookie.split("=")[1];
    await prisma.$executeRaw`
      UPDATE auth_sessions
      SET last_activity_at = clock_timestamp() - INTERVAL '31 minutes',
          expires_at = clock_timestamp() - INTERVAL '1 minute'
      WHERE session_token_hash = ${hashOpaqueToken(token)}
    `;

    const response = await me(
      new NextRequest("http://localhost/api/v1/auth/me", {
        headers: { cookie },
      }),
    );
    expect(response.status).toBe(401);
  });

  it("rate-limits login and returns Retry-After", async () => {
    const owner = await prisma.ownerUser.findUniqueOrThrow({ where: { id: 1 } });
    let lastStatus = 0;
    let retryAfter: string | null = null;
    for (let i = 0; i < 12; i += 1) {
      const response = await login(
        jsonRequest(
          "http://localhost/api/v1/auth/login",
          { email: owner.email, password: "wrong-password" },
          { "x-forwarded-for": "203.0.113.10" },
        ),
      );
      lastStatus = response.status;
      retryAfter = response.headers.get("Retry-After");
      if (response.status === 429) {
        break;
      }
    }
    expect(lastStatus).toBe(429);
    expect(Number(retryAfter)).toBeGreaterThan(0);
  });
});
