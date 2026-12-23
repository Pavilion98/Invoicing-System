import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email().max(254));

export const createClientSchema = z.object({
  contactName: z.string().trim().min(1, "contactName is required").max(200),
  companyName: z.string().trim().max(200).optional().nullable(),
  email: emailSchema,
  phone: z.string().trim().max(50).optional().nullable(),
  billingAddress: z.string().trim().optional().nullable(),
  defaultPaymentTermsDays: z.number().int().min(0).max(3650).optional(),
});

export const updateClientSchema = createClientSchema
  .partial()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one field is required",
  });

export const clientIdSchema = z.uuid("id must be a valid UUID");

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
