import { SESSION_COOKIE_NAME } from "@/constants/auth";
import { sessionCookieOptions } from "@/lib/auth/cookies";
import {
  handleError,
  jsonData,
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
import { loginSchema } from "@/types/auth";
import { NextRequest } from "next/server";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    const body = await parseJsonBody(request);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const response = zodUnprocessable(parsed.error.issues);
      logRouteResult({
        requestId,
        operationId: "loginOwner",
        method: "POST",
        pathname,
        status: response.status,
      });
      return response;
    }

    const result = await AuthService.login({
      email: parsed.data.email,
      password: parsed.data.password,
      ip: getClientIp(request),
    });

    const response = jsonData(result.body);
    response.cookies.set(
      SESSION_COOKIE_NAME,
      result.token,
      sessionCookieOptions(),
    );
    logRouteResult({
      requestId,
      operationId: "loginOwner",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to sign in");
    logRouteResult({
      requestId,
      operationId: "loginOwner",
      method: "POST",
      pathname,
      status: response.status,
    });
    return response;
  }
}
