import { randomBytes } from "node:crypto";
import { sha256Hex } from "@/lib/crypto/hash";

export function createOpaqueToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function hashOpaqueToken(token: string): string {
  return sha256Hex(token);
}
