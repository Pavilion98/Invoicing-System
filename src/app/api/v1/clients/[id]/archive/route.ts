import { requireOwnerSession } from "@/lib/auth/guard";
import { handleError, jsonData, requireValidUuid } from "@/lib/http";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import { ClientService, serializeClient } from "@/services/client-service";
import { NextRequest } from "next/server";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    await requireOwnerSession(request);
    const { id } = await params;
    const clientId = requireValidUuid(id, "id");
    const client = await ClientService.archiveClient(clientId);
    const response = jsonData(serializeClient(client));
    logRouteResult({
      requestId,
      operationId: "archiveClient",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to archive client");
    logRouteResult({
      requestId,
      operationId: "archiveClient",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  }
}
