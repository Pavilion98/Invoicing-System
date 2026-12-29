import { jsonData, parseJsonBody, requireValidUuid, zodUnprocessable } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { voidInvoiceSchema } from "@/types/invoice";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "voidInvoice",
    "POST",
    async (session) => {
      const { invoiceId } = await params;
      let payload: unknown = {};
      if ((request.headers.get("content-type") ?? "").includes("application/json")) {
        payload = await parseJsonBody(request);
      }
      const parsed = voidInvoiceSchema.safeParse(payload);
      if (!parsed.success) {
        return zodUnprocessable(parsed.error.issues);
      }
      return jsonData(
        await InvoiceService.voidInvoice(
          requireValidUuid(invoiceId, "invoiceId"),
          parsed.data.reason,
          session.owner.id,
        ),
      );
    },
    "Failed to void invoice",
  );
}
