import { requireOwnerSession } from "@/lib/auth/guard";
import { handleError, jsonData } from "@/lib/http";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    const session = await requireOwnerSession(request);
    const response = jsonData(session.owner);
    logRouteResult({
      requestId,
      operationId: "getCurrentOwner",
      method: "GET",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to load current owner");
    logRouteResult({
      requestId,
      operationId: "getCurrentOwner",
      method: "GET",
      pathname,
      status: response.status,
    });
    return response;
  }
}
