import { jsonData, requireValidUuid } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { ReminderSettingsService } from "@/services/reminder-settings-service";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; pauseId: string }> },
) {
  return withOwnerRoute(
    request,
    "resumeClientReminderPause",
    "POST",
    async (session) => {
      const { id, pauseId } = await params;
      return jsonData(
        await ReminderSettingsService.resumePause(
          requireValidUuid(id, "id"),
          requireValidUuid(pauseId, "pauseId"),
          session.owner.id,
        ),
      );
    },
    "Failed to resume reminder pause",
  );
}
