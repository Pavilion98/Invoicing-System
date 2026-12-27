import { jsonList } from "@/lib/http";
import { paginationMeta, parsePageParams } from "@/lib/http/query";
import { withOwnerRoute } from "@/lib/http/route";
import { AlertService } from "@/services/alert-service";
import { BadRequestError } from "@/types/errors";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return withOwnerRoute(
    request,
    "listOperationalAlerts",
    "GET",
    async () => {
      const url = new URL(request.url);
      const { page, pageSize } = parsePageParams(url);
      const statusRaw = url.searchParams.get("status") ?? "open";
      if (!["open", "dismissed", "resolved"].includes(statusRaw)) {
        throw new BadRequestError("Invalid status query", "BAD_REQUEST");
      }
      const result = await AlertService.list({
        status: statusRaw as "open" | "dismissed" | "resolved",
        page,
        pageSize,
      });
      return jsonList(result.data, paginationMeta(page, pageSize, result.total));
    },
    "Failed to list operational alerts",
  );
}
