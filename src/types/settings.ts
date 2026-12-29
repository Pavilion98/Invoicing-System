import { z } from "zod";

const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254))
  .nullable()
  .optional();

export const studioSettingsUpdateSchema = z
  .object({
    studioName: z.string().trim().min(1).max(200).optional(),
    studioAddress: z.string().nullable().optional(),
    studioPhone: z.string().max(50).nullable().optional(),
    studioEmail: optionalEmail,
    vatNumber: z.string().max(100).nullable().optional(),
    paymentInstructions: z.string().nullable().optional(),
    senderName: z.string().max(200).nullable().optional(),
    senderEmail: optionalEmail,
    replyToEmail: optionalEmail,
  })
  .strict()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one field is required",
  });
