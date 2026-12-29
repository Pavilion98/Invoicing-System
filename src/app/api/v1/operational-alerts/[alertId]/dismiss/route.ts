import { jsonData, requireValidUuid } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { AlertService } from "@/services/alert-service";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ alertId: string }> },
) {
  return withOwnerRoute(
    request,
    "dismissOperationalAlert",
    "POST",
    async (session) => {
      const { alertId } = await params;
      return jsonData(
        await AlertService.dismiss(
          requireValidUuid(alertId, "alertId"),
          session.owner.id,
        ),
      );
    },
    "Failed to dismiss operational alert",
  );
}
