import { jsonData, requireValidUuid } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { AlertService } from "@/services/alert-service";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ alertId: string }> },
) {
  return withOwnerRoute(
    request,
    "getOperationalAlert",
    "GET",
    async () => {
      const { alertId } = await params;
      return jsonData(await AlertService.get(requireValidUuid(alertId, "alertId")));
    },
    "Failed to get operational alert",
  );
}
