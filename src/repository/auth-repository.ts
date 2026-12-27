import { prisma } from "@/lib/db";
import type { Prisma } from "../../generated/prisma/client";

type Db = Prisma.TransactionClient | typeof prisma;

export type SessionOwnerRow = {
  session_id: string;
  owner_id: number;
  email: string;
  is_active: boolean;
  last_login_at: Date | null;
  expires_at: Date;
};

export class AuthRepository {
  static findOwnerByEmail(email: string, db: Db = prisma) {
    return db.ownerUser.findUnique({ where: { email } });
  }

  static findOwnerById(id: number, db: Db = prisma) {
    return db.ownerUser.findUnique({ where: { id } });
  }

  static async createSession(
    input: { ownerUserId: number; sessionTokenHash: string },
    db: Db = prisma,
  ) {
    const rows = await db.$queryRaw<Array<{ id: string; expires_at: Date }>>`
      INSERT INTO auth_sessions (
        id,
        owner_user_id,
        session_token_hash,
        last_activity_at,
        expires_at,
        created_at
      )
      VALUES (
        gen_random_uuid(),
        ${input.ownerUserId},
        ${input.sessionTokenHash},
        clock_timestamp(),
        clock_timestamp() + INTERVAL '30 minutes',
        clock_timestamp()
      )
      RETURNING id, expires_at
    `;
    return rows[0];
  }

  static async findValidSession(sessionTokenHash: string, db: Db = prisma) {
    const rows = await db.$queryRaw<SessionOwnerRow[]>`
      SELECT
        s.id AS session_id,
        o.id AS owner_id,
        o.email,
        o.is_active,
        o.last_login_at,
        s.expires_at
      FROM auth_sessions s
      JOIN owner_users o ON o.id = s.owner_user_id
      WHERE s.session_token_hash = ${sessionTokenHash}
        AND s.revoked_at IS NULL
        AND s.expires_at > clock_timestamp()
        AND s.last_activity_at > clock_timestamp() - INTERVAL '30 minutes'
    `;
    return rows[0] ?? null;
  }

  static async touchSession(sessionId: string, db: Db = prisma) {
    const rows = await db.$queryRaw<Array<{ expires_at: Date }>>`
      UPDATE auth_sessions
      SET
        last_activity_at = clock_timestamp(),
        expires_at = clock_timestamp() + INTERVAL '30 minutes'
      WHERE id = ${sessionId}::uuid
        AND revoked_at IS NULL
        AND expires_at > clock_timestamp()
      RETURNING expires_at
    `;
    return rows[0] ?? null;
  }

  static async revokeSession(sessionTokenHash: string, db: Db = prisma) {
    await db.$executeRaw`
      UPDATE auth_sessions
      SET revoked_at = clock_timestamp()
      WHERE session_token_hash = ${sessionTokenHash}
        AND revoked_at IS NULL
    `;
  }

  static async revokeAllSessions(ownerUserId: number, db: Db = prisma) {
    await db.$executeRaw`
      UPDATE auth_sessions
      SET revoked_at = clock_timestamp()
      WHERE owner_user_id = ${ownerUserId}
        AND revoked_at IS NULL
    `;
  }

  static async markLogin(ownerUserId: number, db: Db = prisma) {
    await db.$executeRaw`
      UPDATE owner_users
      SET last_login_at = clock_timestamp(),
          updated_at = clock_timestamp()
      WHERE id = ${ownerUserId}
    `;
  }

  static async createResetToken(
    input: { ownerUserId: number; tokenHash: string },
    db: Db = prisma,
  ) {
    await db.$executeRaw`
      INSERT INTO password_reset_tokens (
        id,
        owner_user_id,
        token_hash,
        expires_at,
        created_at
      )
      VALUES (
        gen_random_uuid(),
        ${input.ownerUserId},
        ${input.tokenHash},
        clock_timestamp() + INTERVAL '30 minutes',
        clock_timestamp()
      )
    `;
  }

  static async consumeResetToken(tokenHash: string, db: Db = prisma) {
    const rows = await db.$queryRaw<
      Array<{ id: string; owner_user_id: number }>
    >`
      UPDATE password_reset_tokens
      SET used_at = clock_timestamp()
      WHERE token_hash = ${tokenHash}
        AND used_at IS NULL
        AND expires_at > clock_timestamp()
      RETURNING id, owner_user_id
    `;
    return rows[0] ?? null;
  }

  static async updatePassword(
    ownerUserId: number,
    passwordHash: string,
    db: Db = prisma,
  ) {
    await db.ownerUser.update({
      where: { id: ownerUserId },
      data: { passwordHash },
    });
  }
}
