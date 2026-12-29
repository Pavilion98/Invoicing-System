import { jsonData, requireValidUuid } from "@/lib/http";
import { withOwnerRoute } from "@/lib/http/route";
import { RetainerService } from "@/services/retainer-service";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ retainerId: string }> },
) {
  return withOwnerRoute(
    request,
    "listRetainerBillings",
    "GET",
    async () => {
      const { retainerId } = await params;
      return jsonData(
        await RetainerService.listBillings(
          requireValidUuid(retainerId, "retainerId"),
        ),
      );
    },
    "Failed to list retainer billings",
  );
}
