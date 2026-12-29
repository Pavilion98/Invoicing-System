import { jsonData, parseJsonBody, requireValidUuid, zodUnprocessable } from "@/lib/http";
import { getRequestPathname } from "@/lib/http/request-context";
import { withOwnerRoute } from "@/lib/http/route";
import { isValidIdempotencyKey } from "@/lib/idempotency/canonical";
import { runIdempotent } from "@/lib/idempotency/run";
import { InvoiceService, processEmailAttempt } from "@/services/invoice-service";
import { prisma } from "@/lib/db";
import { BadRequestError } from "@/types/errors";
import { resendInvoiceSchema } from "@/types/invoice";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> },
) {
  return withOwnerRoute(
    request,
    "resendInvoice",
    "POST",
    async () => {
      const { invoiceId } = await params;
      const id = requireValidUuid(invoiceId, "invoiceId");
      const rawKey = request.headers.get("Idempotency-Key");
      if (!isValidIdempotencyKey(rawKey)) {
        throw new BadRequestError(
          "Missing or malformed Idempotency-Key",
          "MALFORMED_IDEMPOTENCY_KEY",
        );
      }

      let payload: unknown = {};
      const contentType = request.headers.get("content-type") ?? "";
      if (contentType.includes("application/json")) {
        payload = await parseJsonBody(request);
      }
      const parsed = resendInvoiceSchema.safeParse(payload);
      if (!parsed.success) {
        return zodUnprocessable(parsed.error.issues);
      }

      const result = await runIdempotent({
        key: rawKey,
        method: "POST",
        path: getRequestPathname(request),
        payload: parsed.data,
        handler: async (tx) => {
          const attempt = await InvoiceService.enqueueResend(
            id,
            parsed.data.recipientEmail,
            tx,
          );
          return { status: 200, body: { data: attempt } };
        },
      });

      const stored = (result.body as { data: { id: string; status: string } }).data;
      const live = await prisma.emailAttempt.findUnique({ where: { id: stored.id } });
      if (live?.status === "queued") {
        await processEmailAttempt(live.id);
      }
      return jsonData(stored);
    },
    "Failed to resend invoice",
  );
}
