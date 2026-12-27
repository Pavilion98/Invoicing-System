import { createRequestId, logger } from "@/lib/logger";
import { canonicalizePathname } from "@/lib/idempotency/canonical";

export function getRequestPathname(request: Request): string {
  const url = new URL(request.url);
  return canonicalizePathname(url.pathname);
}

export function logRouteResult(input: {
  requestId: string;
  operationId: string;
  method: string;
  pathname: string;
  status: number;
  keyHashPrefix?: string;
}) {
  logger.info({
    requestId: input.requestId,
    operationId: input.operationId,
    method: input.method,
    pathname: input.pathname,
    status: input.status,
    keyHashPrefix: input.keyHashPrefix,
  });
}

export { createRequestId };
