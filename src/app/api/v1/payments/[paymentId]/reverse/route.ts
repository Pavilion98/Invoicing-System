import { jsonData, parseJsonBody, requireValidUuid, zodUnprocessable } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { InvoiceService } from "@/services/invoice-service";
import { paymentReverseSchema } from "@/types/invoice";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ paymentId: string }> },
) {
  return withOwnerRoute(
    request,
    "reversePayment",
    "POST",
    async (session) => {
      const { paymentId } = await params;
      let payload: unknown = {};
      if ((request.headers.get("content-type") ?? "").includes("application/json")) {
        payload = await parseJsonBody(request);
      }
      const parsed = paymentReverseSchema.safeParse(payload);
      if (!parsed.success) {
        return zodUnprocessable(parsed.error.issues);
      }
      return jsonData(
        await InvoiceService.reversePayment(
          requireValidUuid(paymentId, "paymentId"),
          parsed.data.reason,
          session.owner.id,
        ),
      );
    },
    "Failed to reverse payment",
  );
}
