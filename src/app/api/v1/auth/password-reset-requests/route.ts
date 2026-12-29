import {
  handleError,
  parseJsonBody,
  zodUnprocessable,
} from "@/lib/http";
import { getClientIp } from "@/lib/http/client-ip";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import { AuthService } from "@/services/auth-service";
import { passwordResetRequestSchema } from "@/types/auth";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    const body = await parseJsonBody(request);
    const parsed = passwordResetRequestSchema.safeParse(body);
    if (!parsed.success) {
      const response = zodUnprocessable(parsed.error.issues);
      logRouteResult({
        requestId,
        operationId: "requestPasswordReset",
        method: "POST",
        pathname,
        status: response.status,
      });
      return response;
    }

    const result = await AuthService.requestPasswordReset({
      email: parsed.data.email,
      ip: getClientIp(request),
    });
    const response = NextResponse.json(result, { status: 202 });
    logRouteResult({
      requestId,
      operationId: "requestPasswordReset",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to request password reset");
    logRouteResult({
      requestId,
      operationId: "requestPasswordReset",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  }
}
