import {
  handleError,
  noContent,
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
import { passwordResetCompleteSchema } from "@/types/auth";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    const body = await parseJsonBody(request);
    const parsed = passwordResetCompleteSchema.safeParse(body);
    if (!parsed.success) {
      const response = zodUnprocessable(parsed.error.issues);
      logRouteResult({
        requestId,
        operationId: "completePasswordReset",
        method: "POST",
        pathname,
        status: response.status,
      });
      return response;
    }

    await AuthService.completePasswordReset({
      token: parsed.data.token,
      newPassword: parsed.data.newPassword,
      ip: getClientIp(request),
    });
    const response = noContent();
    logRouteResult({
      requestId,
      operationId: "completePasswordReset",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to complete password reset");
    logRouteResult({
      requestId,
      operationId: "completePasswordReset",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  }
}
