import { jsonData, parseJsonBody, requireValidUuid, zodUnprocessable } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { invoiceLineItemInputSchema } from "@/types/invoice";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "addInvoiceLineItem",
    "POST",
    async () => {
      const { invoiceId } = await params;
      const parsed = invoiceLineItemInputSchema.safeParse(await parseJsonBody(request));
      if (!parsed.success) {
        return zodUnprocessable(parsed.error.issues);
      }
      return jsonData(
        await InvoiceService.addLineItem(
          requireValidUuid(invoiceId, "invoiceId"),
          parsed.data,
        ),
        201,
      );
    },
    "Failed to add line item",
  );
}
