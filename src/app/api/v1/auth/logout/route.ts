import { SESSION_COOKIE_NAME } from "@/constants/auth";
import {
  clearedSessionCookieOptions,
  readSessionToken,
} from "@/lib/auth/cookies";
import { requireOwnerSession } from "@/lib/auth/guard";
import { handleError, noContent } from "@/lib/http";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import { AuthService } from "@/services/auth-service";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    await requireOwnerSession(request);
    await AuthService.logout(readSessionToken(request));
    const response = noContent();
    response.cookies.set(
      SESSION_COOKIE_NAME,
      "",
      clearedSessionCookieOptions(),
    );
    logRouteResult({
      requestId,
      operationId: "logoutOwner",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to sign out");
    logRouteResult({
      requestId,
      operationId: "logoutOwner",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  }
}
