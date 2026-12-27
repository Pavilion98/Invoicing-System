import { jsonData, parseJsonBody, requireValidUuid, zodUnprocessable } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { RetainerService } from "@/services/retainer-service";
import { invoiceLineItemInputSchema } from "@/types/invoice";
import { z } from "zod";
import { NextRequest } from "next/server";

const updateSchema = z
  .object({
    billingDay: z.number().int().min(1).max(31).optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    vatEnabled: z.boolean().optional(),
    isActive: z.boolean().optional(),
    lineItems: z.array(invoiceLineItemInputSchema).min(1).optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: "At least one field is required",
  });

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ retainerId: string }> },
) {
  return withOwnerRoute(
    request,
    "getRetainer",
    "GET",
    async () => {
      const { retainerId } = await params;
      return jsonData(await RetainerService.get(requireValidUuid(retainerId, "retainerId")));
    },
    "Failed to get retainer",
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ retainerId: string }> },
) {
  return withOwnerRoute(
    request,
    "updateRetainer",
    "PATCH",
    async () => {
      const { retainerId } = await params;
      const parsed = updateSchema.safeParse(await parseJsonBody(request));
      if (!parsed.success) return zodUnprocessable(parsed.error.issues);
      return jsonData(
        await RetainerService.update(
          requireValidUuid(retainerId, "retainerId"),
          parsed.data,
        ),
      );
    },
    "Failed to update retainer",
  );
}
