import { jsonData, parseJsonBody, requireValidUuid, zodUnprocessable } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { ReminderSettingsService } from "@/services/reminder-settings-service";
import { z } from "zod";
import { NextRequest } from "next/server";

const updateSchema = z.object({ isPaused: z.boolean() }).strict();

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withOwnerRoute(
    request,
    "getClientReminderSettings",
    "GET",
    async () => {
      const { id } = await params;
      return jsonData(
        await ReminderSettingsService.get(requireValidUuid(id, "id")),
      );
    },
    "Failed to load reminder settings",
  );
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return withOwnerRoute(
    request,
    "updateClientReminderSettings",
    "PATCH",
    async (session) => {
      const { id } = await params;
      const parsed = updateSchema.safeParse(await parseJsonBody(request));
      if (!parsed.success) return zodUnprocessable(parsed.error.issues);
      return jsonData(
        await ReminderSettingsService.update(
          requireValidUuid(id, "id"),
          parsed.data.isPaused,
          session.owner.id,
        ),
      );
    },
    "Failed to update reminder settings",
  );
}
