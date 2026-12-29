import { jsonData, requireValidUuid } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "createInvoicePdfAccessLink",
    "POST",
    async () => {
      const { invoiceId } = await params;
      return jsonData(
        await InvoiceService.createPdfAccessLink(
          requireValidUuid(invoiceId, "invoiceId"),
        ),
      );
    },
    "Failed to create PDF access link",
  );
}
