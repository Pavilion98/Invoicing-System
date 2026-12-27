import { jsonList } from "@/lib/http";
import { paginationMeta, parsePageParams } from "@/lib/http/query";
import { withOwnerRoute } from "@/lib/http/route";
import { DashboardService } from "@/services/dashboard-service";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return withOwnerRoute(
    request,
    "getOverdueInvoices",
    "GET",
    async () => {
      const { page, pageSize } = parsePageParams(new URL(request.url));
      const result = await DashboardService.overdueInvoices(page, pageSize);
      return jsonList(result.data, paginationMeta(page, pageSize, result.total));
    },
    "Failed to list overdue invoices",
  );
}
