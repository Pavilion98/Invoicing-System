import { z } from "zod";
import { isMoneyString, isQuantityString } from "@/lib/money";

const moneySchema = z.string().refine(isMoneyString, "Must be a USD amount like 125.00");
const quantitySchema = z
  .string()
  .refine(isQuantityString, "Quantity must be a positive decimal with up to 6 places");
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a date");

export const invoiceLineItemInputSchema = z
  .object({
    description: z.string().trim().min(1),
    quantity: quantitySchema,
    unitPrice: moneySchema,
  })
  .strict();

export const invoiceCreateSchema = z
  .object({
    clientId: z.uuid(),
    issueDate: dateSchema,
    dueDate: dateSchema.optional(),
    vatEnabled: z.boolean().optional(),
    notes: z.string().nullable().optional(),
    lineItems: z.array(invoiceLineItemInputSchema).min(1),
  })
  .strict();

export const invoiceUpdateSchema = z
  .object({
    clientId: z.uuid().optional(),
    issueDate: dateSchema.optional(),
    dueDate: dateSchema.optional(),
    vatEnabled: z.boolean().optional(),
    notes: z.string().nullable().optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one field is required",
  });

export const invoiceLineItemPatchSchema = z
  .object({
    description: z.string().trim().min(1).optional(),
    quantity: quantitySchema.optional(),
    unitPrice: moneySchema.optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one field is required",
  });

export const resendInvoiceSchema = z
  .object({
    recipientEmail: z.string().trim().toLowerCase().pipe(z.email()).optional(),
  })
  .strict();

export const voidInvoiceSchema = z
  .object({
    reason: z.string().max(2000).nullable().optional(),
  })
  .strict();

export const paymentCreateSchema = z
  .object({
    amount: moneySchema,
    paymentDate: dateSchema,
    method: z.enum(["bank_transfer", "cash", "other"]),
    note: z.string().nullable().optional(),
  })
  .strict();

export const paymentReverseSchema = z
  .object({
    reason: z.string().max(2000).nullable().optional(),
  })
  .strict();

export type InvoiceCreateInput = z.infer<typeof invoiceCreateSchema>;
export type InvoiceUpdateInput = z.infer<typeof invoiceUpdateSchema>;
export type InvoiceLineItemInput = z.infer<typeof invoiceLineItemInputSchema>;
export type InvoiceLineItemPatch = z.infer<typeof invoiceLineItemPatchSchema>;
export type PaymentCreateInput = z.infer<typeof paymentCreateSchema>;
