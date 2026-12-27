import { jsonData } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { ReminderSettingsService } from "@/services/reminder-settings-service";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  return withOwnerRoute(
    request,
    "listReminderTemplates",
    "GET",
    async () => jsonData(await ReminderSettingsService.listTemplates()),
    "Failed to list reminder templates",
  );
}
