import { jsonData, jsonList, parseJsonBody, requireValidUuid, zodUnprocessable } from "@/lib/http";
import { paginationMeta, parseOptionalBoolean, parsePageParams } from "@/lib/http/query";
import { withOwnerRoute } from "@/lib/http/route";
import { isValidIdempotencyKey } from "@/lib/idempotency/canonical";
import { runIdempotent } from "@/lib/idempotency/run";
import { getRequestPathname } from "@/lib/http/request-context";
import { InvoiceService } from "@/services/invoice-service";
import { BadRequestError } from "@/types/errors";
import { invoiceCreateSchema } from "@/types/invoice";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return withOwnerRoute(
    request,
    "listInvoices",
    "GET",
    async () => {
      const url = new URL(request.url);
      const { page, pageSize } = parsePageParams(url);
      const clientIdRaw = url.searchParams.get("clientId");
      const lifecycle = url.searchParams.get("lifecycle") as
        | "draft"
        | "sent"
        | "void"
        | null;
      const paymentState = url.searchParams.get("paymentState") as
        | "unpaid"
        | "partially_paid"
        | "paid"
        | null;
      const overdueRaw = url.searchParams.get("overdue");
      const result = await InvoiceService.list({
        page,
        pageSize,
        clientId: clientIdRaw ? requireValidUuid(clientIdRaw, "clientId") : undefined,
        lifecycle: lifecycle ?? undefined,
        paymentState: paymentState ?? undefined,
        overdue:
          overdueRaw === null
            ? undefined
            : parseOptionalBoolean(url, "overdue", false),
        fromIssueDate: url.searchParams.get("fromIssueDate") ?? undefined,
        toIssueDate: url.searchParams.get("toIssueDate") ?? undefined,
      });
      return jsonList(result.data, paginationMeta(page, pageSize, result.total));
    },
    "Failed to list invoices",
  );
}

export async function POST(request: NextRequest) {
  return withOwnerRoute(
    request,
    "createInvoiceDraft",
    "POST",
    async (session) => {
      const rawKey = request.headers.get("Idempotency-Key");
      if (!isValidIdempotencyKey(rawKey)) {
        throw new BadRequestError(
          "Missing or malformed Idempotency-Key",
          "MALFORMED_IDEMPOTENCY_KEY",
        );
      }
      const body = await parseJsonBody(request);
      const parsed = invoiceCreateSchema.safeParse(body);
      if (!parsed.success) {
        return zodUnprocessable(parsed.error.issues);
      }
      const result = await runIdempotent({
        key: rawKey,
        method: "POST",
        path: getRequestPathname(request),
        payload: parsed.data,
        handler: async (tx) => {
          const invoice = await InvoiceService.createDraft(
            parsed.data,
            session.owner.id,
            tx,
          );
          return { status: 201, body: { data: invoice } };
        },
      });
      return jsonData((result.body as { data: unknown }).data, result.status);
    },
    "Failed to create invoice draft",
  );
}
