import { requireValidUuid } from "@/lib/http";
import { withPublicRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withPublicRoute(
    request,
    "downloadInvoicePdf",
    "GET",
    async () => {
      const { invoiceId } = await params;
      const id = requireValidUuid(invoiceId, "invoiceId");
      const accessToken = new URL(request.url).searchParams.get("accessToken");
      const pdf = await InvoiceService.downloadPdf(id, accessToken);
      return new NextResponse(new Uint8Array(pdf.bytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Cache-Control": "no-store",
          "Referrer-Policy": "no-referrer",
          "Content-Disposition": `attachment; filename="${pdf.filename}"`,
        },
      });
    },
    "Failed to download invoice PDF",
  );
}
