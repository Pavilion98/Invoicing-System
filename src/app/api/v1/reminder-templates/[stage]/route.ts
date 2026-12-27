import { jsonData, parseJsonBody, zodUnprocessable } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { ReminderSettingsService } from "@/services/reminder-settings-service";
import { z } from "zod";
import { NextRequest } from "next/server";

const schema = z
  .object({
    subjectTemplate: z.string().max(500),
    bodyTemplate: z.string(),
  })
  .strict();

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ stage: string }> },
) {
  return withOwnerRoute(
    request,
    "updateReminderTemplate",
    "PATCH",
    async (session) => {
      const { stage } = await params;
      const parsed = schema.safeParse(await parseJsonBody(request));
      if (!parsed.success) return zodUnprocessable(parsed.error.issues);
      return jsonData(
        await ReminderSettingsService.updateTemplate(
          stage,
          parsed.data,
          session.owner.id,
        ),
      );
    },
    "Failed to update reminder template",
  );
}
