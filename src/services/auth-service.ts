import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { consumeRateLimits } from "@/lib/auth/rate-limit";
import { createOpaqueToken, hashOpaqueToken } from "@/lib/auth/tokens";
import { getEmailProvider } from "@/lib/email/provider";
import { logger } from "@/lib/logger";
import { AuthRepository } from "@/repository/auth-repository";
import {
  UnauthorizedError,
  UnprocessableError,
} from "@/types/errors";

const GENERIC_LOGIN_FAILURE = "Invalid email or password";
const GENERIC_RESET_FAILURE = "Invalid or expired reset token";

function serializeOwner(owner: {
  id: number;
  email: string;
  isActive: boolean;
  lastLoginAt: Date | null;
}) {
  return {
    id: owner.id,
    email: owner.email,
    isActive: owner.isActive,
    lastLoginAt: owner.lastLoginAt ? owner.lastLoginAt.toISOString() : null,
  };
}

export class AuthService {
  static async login(input: {
    email: string;
    password: string;
    ip: string;
  }) {
    const email = input.email.trim().toLowerCase();
    await consumeRateLimits([
      { bucketKey: `login:ip:${input.ip}`, limit: 10, windowSeconds: 15 * 60 },
      { bucketKey: `login:email:${email}`, limit: 10, windowSeconds: 15 * 60 },
    ]);

    const owner = await AuthRepository.findOwnerByEmail(email);
    const passwordOk = owner
      ? await verifyPassword(input.password, owner.passwordHash)
      : false;

    if (!owner || !passwordOk || !owner.isActive) {
      throw new UnauthorizedError(GENERIC_LOGIN_FAILURE);
    }

    const token = createOpaqueToken();
    const session = await prisma.$transaction(async (tx) => {
      await AuthRepository.markLogin(owner.id, tx);
      return AuthRepository.createSession(
        { ownerUserId: owner.id, sessionTokenHash: hashOpaqueToken(token) },
        tx,
      );
    });

    const refreshed = await AuthRepository.findOwnerById(owner.id);
    return {
      token,
      body: {
        owner: serializeOwner(refreshed ?? owner),
        sessionExpiresAt: session.expires_at.toISOString(),
      },
    };
  }

  static async logout(sessionToken: string | null) {
    if (sessionToken) {
      await AuthRepository.revokeSession(hashOpaqueToken(sessionToken));
    }
  }

  static async requestPasswordReset(input: { email: string; ip: string }) {
    const email = input.email.trim().toLowerCase();
    await consumeRateLimits([
      {
        bucketKey: `reset-request:ip:${input.ip}`,
        limit: 5,
        windowSeconds: 15 * 60,
      },
      {
        bucketKey: "reset-request:global",
        limit: 20,
        windowSeconds: 60 * 60,
      },
    ]);

    const owner = await AuthRepository.findOwnerByEmail(email);
    if (owner?.isActive) {
      const token = createOpaqueToken();
      await AuthRepository.createResetToken({
        ownerUserId: owner.id,
        tokenHash: hashOpaqueToken(token),
      });

      const resetUrl = `${process.env.APP_BASE_URL ?? "http://localhost:3000"}/reset-password?token=${token}`;
      const result = await getEmailProvider().send({
        to: owner.email,
        subject: "Password reset",
        text: `Use this link to reset your password. It expires in 30 minutes.\n${resetUrl}`,
      });

      if (result.outcome !== "accepted") {
        logger.error({
          message: "Password reset email was not accepted",
          outcome: result.outcome,
          code: result.code,
        });
      }
    }

    return {
      message: "If the account exists, password-reset instructions will be sent.",
    };
  }

  static async completePasswordReset(input: {
    token: string;
    newPassword: string;
    ip: string;
  }) {
    const tokenHash = hashOpaqueToken(input.token);
    await consumeRateLimits([
      {
        bucketKey: `reset-complete:ip:${input.ip}`,
        limit: 10,
        windowSeconds: 15 * 60,
      },
      {
        bucketKey: `reset-complete:token:${tokenHash.slice(0, 16)}`,
        limit: 5,
        windowSeconds: 15 * 60,
      },
    ]);

    if (input.newPassword.length < 1) {
      throw new UnprocessableError("Validation failed", "VALIDATION_ERROR", [
        { field: "newPassword", issue: "newPassword is required" },
      ]);
    }

    const passwordHash = await hashPassword(input.newPassword);

    await prisma.$transaction(async (tx) => {
      const consumed = await AuthRepository.consumeResetToken(tokenHash, tx);
      if (!consumed) {
        throw new UnprocessableError(GENERIC_RESET_FAILURE, "VALIDATION_ERROR");
      }

      await AuthRepository.updatePassword(
        consumed.owner_user_id,
        passwordHash,
        tx,
      );
      await AuthRepository.revokeAllSessions(consumed.owner_user_id, tx);
    });
  }
}
