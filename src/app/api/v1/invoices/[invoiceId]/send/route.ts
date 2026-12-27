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
    "sendInvoice",
    "POST",
    async (session) => {
      const { invoiceId } = await params;
      return jsonData(
        await InvoiceService.send(
          requireValidUuid(invoiceId, "invoiceId"),
          session.owner.id,
        ),
      );
    },
    "Failed to send invoice",
  );
}
