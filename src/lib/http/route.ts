import { requireOwnerSession, type OwnerSession } from "@/lib/auth/guard";
import { handleError } from "@/lib/http";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import { NextRequest, NextResponse } from "next/server";

export async function withOwnerRoute(
  request: NextRequest,
  operationId: string,
  method: string,
  handler: (session: OwnerSession) => Promise<NextResponse>,
  fallbackMessage: string,
) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    const session = await requireOwnerSession(request);
    const response = await handler(session);
    logRouteResult({
      requestId,
      operationId,
      method,
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, fallbackMessage);
    logRouteResult({
      requestId,
      operationId,
      method,
      pathname,
      status: response.status,
    });
    return response;
  }
}

export async function withPublicRoute(
  request: NextRequest,
  operationId: string,
  method: string,
  handler: () => Promise<NextResponse>,
  fallbackMessage: string,
) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    const response = await handler();
    logRouteResult({
      requestId,
      operationId,
      method,
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, fallbackMessage);
    logRouteResult({
      requestId,
      operationId,
      method,
      pathname,
      status: response.status,
    });
    return response;
  }
}
