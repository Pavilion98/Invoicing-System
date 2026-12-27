import { SESSION_COOKIE_NAME } from "@/constants/auth";
import { hashOpaqueToken } from "@/lib/auth/tokens";
import { readSessionToken } from "@/lib/auth/cookies";
import { AuthRepository } from "@/repository/auth-repository";
import { UnauthorizedError } from "@/types/errors";

export type OwnerSession = {
  sessionId: string;
  owner: {
    id: number;
    email: string;
    isActive: boolean;
    lastLoginAt: string | null;
  };
  sessionExpiresAt: string;
};

export async function requireOwnerSession(
  request: Request,
): Promise<OwnerSession> {
  const token = readSessionToken(request);
  if (!token) {
    throw new UnauthorizedError("Authentication required");
  }

  const session = await AuthRepository.findValidSession(hashOpaqueToken(token));
  if (!session || !session.is_active) {
    throw new UnauthorizedError("Authentication required");
  }

  const touched = await AuthRepository.touchSession(session.session_id);
  if (!touched) {
    throw new UnauthorizedError("Authentication required");
  }

  return {
    sessionId: session.session_id,
    owner: {
      id: session.owner_id,
      email: session.email,
      isActive: session.is_active,
      lastLoginAt: session.last_login_at
        ? session.last_login_at.toISOString()
        : null,
    },
    sessionExpiresAt: touched.expires_at.toISOString(),
  };
}

export { SESSION_COOKIE_NAME };
