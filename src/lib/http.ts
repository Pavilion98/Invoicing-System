import { Prisma } from "../../generated/prisma/client";
import {
  AppError,
  BadRequestError,
  TooManyRequestsError,
  UnprocessableError,
} from "@/types/errors";
import { logger } from "@/lib/logger";
import { NextResponse } from "next/server";
import type { ZodIssue } from "zod";

export type ErrorDetail = {
  field?: string;
  issue: string;
};

export function jsonData<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  details: ErrorDetail[] = [],
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        details,
      },
    },
    { status },
  );
}

export function ok<T>(data: T) {
  return jsonData(data, 200);
}

export function created<T>(data: T) {
  return jsonData(data, 201);
}

export function accepted<T>(data: T) {
  return jsonData(data, 202);
}

export function noContent() {
  return new NextResponse(null, { status: 204 });
}

export function jsonList<T>(
  data: T[],
  pagination: { page: number; pageSize: number; total: number },
  extra: Record<string, unknown> = {},
) {
  return NextResponse.json({ data, pagination, ...extra });
}

export function unauthorized(
  message = "Authentication required",
  code = "UNAUTHORIZED",
) {
  return jsonError(401, code, message);
}

export function tooManyRequests(retryAfterSeconds: number) {
  const response = jsonError(429, "RATE_LIMITED", "Too many requests");
  response.headers.set("Retry-After", String(Math.max(1, retryAfterSeconds)));
  return response;
}

export function badRequest(
  message: string,
  details: ErrorDetail[] = [],
  code = "BAD_REQUEST",
) {
  return jsonError(400, code, message, details);
}

export function unprocessable(
  message: string,
  details: ErrorDetail[] = [],
  code = "VALIDATION_ERROR",
) {
  return jsonError(422, code, message, details);
}

export function conflict(
  message: string,
  details: ErrorDetail[] = [],
  code = "CONFLICT",
) {
  return jsonError(409, code, message, details);
}

export function notFound(message = "Not found", code = "NOT_FOUND") {
  return jsonError(404, code, message);
}

export function zodIssuesToDetails(issues: ZodIssue[]): ErrorDetail[] {
  return issues.map((issue) => ({
    field: issue.path.join(".") || undefined,
    issue: issue.message,
  }));
}

export function zodUnprocessable(issues: ZodIssue[]) {
  return unprocessable("Validation failed", zodIssuesToDetails(issues));
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new BadRequestError("Malformed JSON body", "MALFORMED_JSON", [
      { field: "body", issue: "Invalid JSON body" },
    ]);
  }
}

export function handleError(error: unknown, fallbackMessage: string) {
  if (error instanceof TooManyRequestsError) {
    return tooManyRequests(error.retryAfterSeconds);
  }

  if (error instanceof AppError) {
    return jsonError(error.statusCode, error.code, error.message, error.details);
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      return notFound("Not found");
    }
  }

  logger.error({
    message: fallbackMessage,
    errorName: error instanceof Error ? error.name : "unknown",
  });
  return jsonError(500, "INTERNAL_ERROR", fallbackMessage);
}

export function requireValidUuid(value: string, field: string): string {
  const uuidPattern =
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

  if (!uuidPattern.test(value)) {
    throw new BadRequestError("Malformed UUID", "MALFORMED_UUID", [
      { field, issue: `${field} must be a valid UUID` },
    ]);
  }

  return value.toLowerCase();
}

export { UnprocessableError };
