import { jsonData } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { DashboardService } from "@/services/dashboard-service";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return withOwnerRoute(
    request,
    "getUpcomingRetainers",
    "GET",
    async () => jsonData(await DashboardService.upcomingRetainers()),
    "Failed to list upcoming retainers",
  );
}
