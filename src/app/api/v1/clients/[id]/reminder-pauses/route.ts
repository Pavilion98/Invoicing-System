import { jsonData, requireValidUuid } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { ReminderSettingsService } from "@/services/reminder-settings-service";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withOwnerRoute(
    request,
    "openClientReminderPause",
    "POST",
    async (session) => {
      const { id } = await params;
      return jsonData(
        await ReminderSettingsService.openPause(
          requireValidUuid(id, "id"),
          session.owner.id,
        ),
        201,
      );
    },
    "Failed to open reminder pause",
  );
}
