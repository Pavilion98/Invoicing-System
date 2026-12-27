import { SESSION_COOKIE_NAME } from "@/constants/auth";
import { hashPassword } from "@/lib/auth/password";
import { createOpaqueToken, hashOpaqueToken } from "@/lib/auth/tokens";
import { prisma } from "@/lib/db";
import { AuthRepository } from "@/repository/auth-repository";

export const TEST_OWNER_PASSWORD = "test-owner-password";

export async function ensureTestOwnerPassword() {
  const passwordHash = await hashPassword(TEST_OWNER_PASSWORD);
  await prisma.ownerUser.update({
    where: { id: 1 },
    data: { passwordHash, isActive: true },
  });
}

export async function createOwnerSessionCookie(): Promise<string> {
  await ensureTestOwnerPassword();
  const token = createOpaqueToken();
  await AuthRepository.createSession({
    ownerUserId: 1,
    sessionTokenHash: hashOpaqueToken(token),
  });
  return `${SESSION_COOKIE_NAME}=${token}`;
}
