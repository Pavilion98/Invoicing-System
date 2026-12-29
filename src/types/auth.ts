import { z } from "zod";

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
    password: z.string().min(1),
  })
  .strict();

export const passwordResetRequestSchema = z
  .object({
    email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  })
  .strict();

export const passwordResetCompleteSchema = z
  .object({
    token: z.string().min(32),
    newPassword: z.string().min(1),
  })
  .strict();
