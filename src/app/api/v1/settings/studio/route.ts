import { requireOwnerSession } from "@/lib/auth/guard";
import {
  handleError,
  jsonData,
  parseJsonBody,
  zodUnprocessable,
} from "@/lib/http";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import { SettingsService } from "@/services/settings-service";
import { studioSettingsUpdateSchema } from "@/types/settings";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);
  try {
    await requireOwnerSession(request);
    const response = jsonData(await SettingsService.getStudioSettings());
    logRouteResult({
      requestId,
      operationId: "getStudioSettings",
      method: "GET",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to load studio settings");
    logRouteResult({
      requestId,
      operationId: "getStudioSettings",
      method: "GET",
      pathname,
      status: response.status,
    });
    return response;
  }
}

export async function PATCH(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);
  try {
    const session = await requireOwnerSession(request);
    const body = await parseJsonBody(request);
    const parsed = studioSettingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      const response = zodUnprocessable(parsed.error.issues);
      logRouteResult({
        requestId,
        operationId: "updateStudioSettings",
        method: "PATCH",
        pathname,
        status: response.status,
      });
      return response;
    }
    const response = jsonData(
      await SettingsService.updateStudioSettings(
        parsed.data,
        session.owner.id,
      ),
    );
    logRouteResult({
      requestId,
      operationId: "updateStudioSettings",
      method: "PATCH",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to update studio settings");
    logRouteResult({
      requestId,
      operationId: "updateStudioSettings",
      method: "PATCH",
      pathname,
      status: response.status,
    });
    return response;
  }
}
