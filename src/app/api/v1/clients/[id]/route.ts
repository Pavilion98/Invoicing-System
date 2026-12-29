import { requireOwnerSession } from "@/lib/auth/guard";
import {
  handleError,
  jsonData,
  parseJsonBody,
  requireValidUuid,
  zodUnprocessable,
} from "@/lib/http";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import { ClientService, serializeClient } from "@/services/client-service";
import { updateClientSchema } from "@/types/client";
import { NextRequest } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    await requireOwnerSession(request);
    const { id } = await params;
    const clientId = requireValidUuid(id, "id");
    const client = await ClientService.getClient(clientId);
    const response = jsonData(serializeClient(client));
    logRouteResult({
      requestId,
      operationId: "getClient",
      method: "GET",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to get client");
    logRouteResult({
      requestId,
      operationId: "getClient",
      method: "GET",
      pathname,
      status: response.status,
    });
    return response;
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    await requireOwnerSession(request);
    const { id } = await params;
    const clientId = requireValidUuid(id, "id");
    const body = await parseJsonBody(request);
    const parsedData = updateClientSchema.safeParse(body);

    if (!parsedData.success) {
      const response = zodUnprocessable(parsedData.error.issues);
      logRouteResult({
        requestId,
        operationId: "updateClient",
        method: "PATCH",
        pathname,
        status: response.status,
      });
      return response;
    }

    const client = await ClientService.updateClient(clientId, parsedData.data);
    const response = jsonData(serializeClient(client));
    logRouteResult({
      requestId,
      operationId: "updateClient",
      method: "PATCH",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to update client");
    logRouteResult({
      requestId,
      operationId: "updateClient",
      method: "PATCH",
      pathname,
      status: response.status,
    });
    return response;
  }
}
