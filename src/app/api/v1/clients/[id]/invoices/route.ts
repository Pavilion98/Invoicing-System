import { jsonList } from "@/lib/http";
import { paginationMeta, parsePageParams } from "@/lib/http/query";
import { withOwnerRoute } from "@/lib/http/route";
import { requireValidUuid } from "@/lib/http";
import { InvoiceService } from "@/services/invoice-service";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withOwnerRoute(
    request,
    "listClientInvoices",
    "GET",
    async () => {
      const { id } = await params;
      const clientId = requireValidUuid(id, "id");
      const { page, pageSize } = parsePageParams(new URL(request.url));
      const result = await InvoiceService.listClientInvoices(
        clientId,
        page,
        pageSize,
      );
      return jsonList(result.data, paginationMeta(page, pageSize, result.total), {
        totalUnpaidBalance: result.totalUnpaidBalance,
      });
    },
    "Failed to list client invoices",
  );
}
