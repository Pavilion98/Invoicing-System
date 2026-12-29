import { jsonData, requireValidUuid } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { RetainerService } from "@/services/retainer-service";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ retainerId: string }> },
) {
  return withOwnerRoute(
    request,
    "resumeRetainer",
    "POST",
    async () => {
      const { retainerId } = await params;
      return jsonData(
        await RetainerService.resume(requireValidUuid(retainerId, "retainerId")),
      );
    },
    "Failed to resume retainer",
  );
}
