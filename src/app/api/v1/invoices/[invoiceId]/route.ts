import {
  jsonData,
  parseJsonBody,
  requireValidUuid,
  zodUnprocessable,
} from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { invoiceUpdateSchema } from "@/types/invoice";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "getInvoice",
    "GET",
    async () => {
      const { invoiceId } = await params;
      return jsonData(await InvoiceService.get(requireValidUuid(invoiceId, "invoiceId")));
    },
    "Failed to get invoice",
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "updateInvoiceDraft",
    "PATCH",
    async () => {
      const { invoiceId } = await params;
      const id = requireValidUuid(invoiceId, "invoiceId");
      const parsed = invoiceUpdateSchema.safeParse(await parseJsonBody(request));
      if (!parsed.success) {
        return zodUnprocessable(parsed.error.issues);
      }
      return jsonData(await InvoiceService.updateDraft(id, parsed.data));
    },
    "Failed to update invoice draft",
  );
}
