import { requireOwnerSession } from "@/lib/auth/guard";
import {
  handleError,
  jsonData,
  jsonList,
  parseJsonBody,
  zodUnprocessable,
} from "@/lib/http";
import {
  paginationMeta,
  parseOptionalBoolean,
  parsePageParams,
} from "@/lib/http/query";
import {
  createRequestId,
  getRequestPathname,
  logRouteResult,
} from "@/lib/http/request-context";
import {
  hashIdempotencyKey,
  isValidIdempotencyKey,
} from "@/lib/idempotency/canonical";
import { runIdempotent } from "@/lib/idempotency/run";
import { ClientService, serializeClient } from "@/services/client-service";
import { BadRequestError } from "@/types/errors";
import { createClientSchema } from "@/types/client";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);

  try {
    await requireOwnerSession(request);
    const url = new URL(request.url);
    const { page, pageSize } = parsePageParams(url);
    const includeArchived = parseOptionalBoolean(url, "includeArchived", false);
    const search = url.searchParams.get("search") ?? undefined;
    const result = await ClientService.listClients({
      page,
      pageSize,
      search,
      includeArchived,
    });
    const response = jsonList(
      result.clients.map(serializeClient),
      paginationMeta(page, pageSize, result.total),
    );
    logRouteResult({
      requestId,
      operationId: "listClients",
      method: "GET",
      pathname,
      status: response.status,
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to list clients");
    logRouteResult({
      requestId,
      operationId: "listClients",
      method: "GET",
      pathname,
      status: response.status,
    });
    return response;
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const pathname = getRequestPathname(request);
  const rawKey = request.headers.get("Idempotency-Key");

  try {
    await requireOwnerSession(request);
    if (!isValidIdempotencyKey(rawKey)) {
      throw new BadRequestError(
        "Missing or malformed Idempotency-Key",
        "MALFORMED_IDEMPOTENCY_KEY",
        [
          {
            field: "Idempotency-Key",
            issue: "Idempotency-Key must be 16 to 64 printable characters",
          },
        ],
      );
    }

    const body = await parseJsonBody(request);
    const parsedData = createClientSchema.safeParse(body);

    if (!parsedData.success) {
      const response = zodUnprocessable(parsedData.error.issues);
      logRouteResult({
        requestId,
        operationId: "createClient",
        method: "POST",
        pathname,
        status: response.status,
        keyHashPrefix: hashIdempotencyKey(rawKey).slice(0, 8),
      });
      return response;
    }

    const result = await runIdempotent({
      key: rawKey,
      method: "POST",
      path: pathname,
      payload: parsedData.data,
      handler: async (tx) => {
        const client = await ClientService.createClient(parsedData.data, tx);
        return {
          status: 201,
          body: { data: serializeClient(client) },
        };
      },
    });

    const response = jsonData(
      (result.body as { data: unknown }).data,
      result.status,
    );
    logRouteResult({
      requestId,
      operationId: "createClient",
      method: "POST",
      pathname,
      status: response.status,
      keyHashPrefix: hashIdempotencyKey(rawKey).slice(0, 8),
    });
    return response;
  } catch (error) {
    const response = handleError(error, "Failed to create client");
    logRouteResult({
      requestId,
      operationId: "createClient",
      method: "POST",
      pathname,
      status: response.status,
      keyHashPrefix:
        rawKey && isValidIdempotencyKey(rawKey)
          ? hashIdempotencyKey(rawKey).slice(0, 8)
          : undefined,
    });
    return response;
  }
}
