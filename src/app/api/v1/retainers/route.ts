import { jsonData, parseJsonBody, zodUnprocessable } from "@/lib/http";
import { parseOptionalBoolean } from "@/lib/http/query";
import { withOwnerRoute } from "@/lib/http/route";
import { RetainerService } from "@/services/retainer-service";
import { invoiceLineItemInputSchema } from "@/types/invoice";
import { z } from "zod";
import { NextRequest } from "next/server";

const createSchema = z
  .object({
    clientId: z.uuid(),
    billingDay: z.number().int().min(1).max(31),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    vatEnabled: z.boolean().optional(),
    lineItems: z.array(invoiceLineItemInputSchema).min(1),
  })
  .strict();

export async function GET(request: NextRequest) {
  return withOwnerRoute(
    request,
    "listRetainers",
    "GET",
    async () => {
      const url = new URL(request.url);
      const activeRaw = url.searchParams.get("active");
      const active =
        activeRaw === null ? undefined : parseOptionalBoolean(url, "active", true);
      return jsonData(await RetainerService.list(active));
    },
    "Failed to list retainers",
  );
}

export async function POST(request: NextRequest) {
  return withOwnerRoute(
    request,
    "createRetainer",
    "POST",
    async (session) => {
      const parsed = createSchema.safeParse(await parseJsonBody(request));
      if (!parsed.success) return zodUnprocessable(parsed.error.issues);
      return jsonData(
        await RetainerService.create(parsed.data, session.owner.id),
        201,
      );
    },
    "Failed to create retainer",
  );
}
