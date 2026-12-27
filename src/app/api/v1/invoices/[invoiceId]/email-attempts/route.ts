import { jsonData, requireValidUuid } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "listInvoiceEmailAttempts",
    "GET",
    async () => {
      const { invoiceId } = await params;
      return jsonData(
        await InvoiceService.listEmailAttempts(
          requireValidUuid(invoiceId, "invoiceId"),
        ),
      );
    },
    "Failed to list email attempts",
  );
}
