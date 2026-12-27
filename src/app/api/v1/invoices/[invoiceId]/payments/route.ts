import { jsonData, parseJsonBody, requireValidUuid, zodUnprocessable } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { paymentCreateSchema } from "@/types/invoice";
import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "listInvoicePayments",
    "GET",
    async () => {
      const { invoiceId } = await params;
      const result = await InvoiceService.listPayments(
        requireValidUuid(invoiceId, "invoiceId"),
      );
      return NextResponse.json(result);
    },
    "Failed to list payments",
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "recordInvoicePayment",
    "POST",
    async (session) => {
      const { invoiceId } = await params;
      const parsed = paymentCreateSchema.safeParse(await parseJsonBody(request));
      if (!parsed.success) {
        return zodUnprocessable(parsed.error.issues);
      }
      return jsonData(
        await InvoiceService.recordPayment(
          requireValidUuid(invoiceId, "invoiceId"),
          parsed.data,
          session.owner.id,
        ),
        201,
      );
    },
    "Failed to record payment",
  );
}
