import { requireOwnerSession } from "@/lib/auth/guard";
import { handleError, jsonData } from "@/lib/http";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import { SettingsService } from "@/services/settings-service";
import { BadRequestError } from "@/types/errors";
import { NextRequest } from "next/server";

export async function PUT(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);
  try {
    const session = await requireOwnerSession(request);
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new BadRequestError("Malformed logo upload", "BAD_REQUEST", [
        { field: "file", issue: "file is required" },
      ]);
    }
    const response = jsonData(
      await SettingsService.uploadLogo(file, session.owner.id),
    );
    logRouteResult({
      requestId,
      operationId: "uploadStudioLogo",
      method: "PUT",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to upload studio logo");
    logRouteResult({
      requestId,
      operationId: "uploadStudioLogo",
      method: "PUT",
      pathname,
      status: response.status,
    });
    return response;
  }
}
