import type { ApiError } from "@/prototype/types";

export function apiError(
  code: string,
  message: string,
  details?: Array<{ field?: string; issue: string }>,
): ApiError {
  return { error: { code, message, details } };
}

export const FIXTURE_ERRORS = {
  badRequest: apiError("BAD_REQUEST", "The request could not be parsed."),
  unauthorized: apiError("UNAUTHORIZED", "Authentication is required."),
  invalidCredentials: apiError("UNAUTHORIZED", "Invalid email or password."),
  notFound: apiError("NOT_FOUND", "The requested resource was not found."),
  conflict: apiError("CONFLICT", "The request conflicts with the current resource state."),
  clientArchived: apiError("CLIENT_ARCHIVED", "The selected client is archived."),
  validation: apiError("VALIDATION_ERROR", "One or more fields are invalid.", [
    { field: "email", issue: "Enter a valid email address." },
  ]),
  rateLimited: apiError("RATE_LIMITED", "Too many attempts. Try again later."),
  server: apiError("INTERNAL_ERROR", "Something went wrong. Try again."),
  gone: apiError("GONE", "This PDF link has expired or has already been used."),
  payloadTooLarge: apiError("PAYLOAD_TOO_LARGE", "The uploaded file exceeds the 2 MB limit."),
  unsupportedMedia: apiError("UNSUPPORTED_MEDIA_TYPE", "The logo must be a PNG or JPEG image."),
} as const;
