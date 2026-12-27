import {
  jsonData,
  noContent,
  parseJsonBody,
  requireValidUuid,
  zodUnprocessable,
} from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { invoiceLineItemPatchSchema } from "@/types/invoice";
import { NextRequest } from "next/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string; lineItemId: string }> },
) {
  return withOwnerRoute(
    request,
    "updateInvoiceLineItem",
    "PATCH",
    async () => {
      const { invoiceId, lineItemId } = await params;
      const parsed = invoiceLineItemPatchSchema.safeParse(await parseJsonBody(request));
      if (!parsed.success) {
        return zodUnprocessable(parsed.error.issues);
      }
      return jsonData(
        await InvoiceService.updateLineItem(
          requireValidUuid(invoiceId, "invoiceId"),
          requireValidUuid(lineItemId, "lineItemId"),
          parsed.data,
        ),
      );
    },
    "Failed to update line item",
  );
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string; lineItemId: string }> },
) {
  return withOwnerRoute(
    request,
    "deleteInvoiceLineItem",
    "DELETE",
    async () => {
      const { invoiceId, lineItemId } = await params;
      await InvoiceService.deleteLineItem(
        requireValidUuid(invoiceId, "invoiceId"),
        requireValidUuid(lineItemId, "lineItemId"),
      );
      return noContent();
    },
    "Failed to delete line item",
  );
}
