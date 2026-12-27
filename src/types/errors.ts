export type ErrorDetail = {
  field?: string;
  issue: string;
};

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details: ErrorDetail[];

  constructor(
    message: string,
    statusCode = 400,
    code = "BAD_REQUEST",
    details: ErrorDetail[] = [],
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(
    message = "Bad request",
    code = "BAD_REQUEST",
    details: ErrorDetail[] = [],
  ) {
    super(message, 400, code, details);
    this.name = "BadRequestError";
  }
}

export class UnprocessableError extends AppError {
  constructor(
    message = "Validation failed",
    code = "VALIDATION_ERROR",
    details: ErrorDetail[] = [],
  ) {
    super(message, 422, code, details);
    this.name = "UnprocessableError";
  }
}

export class ConflictError extends AppError {
  constructor(
    message = "Conflict",
    code = "CONFLICT",
    details: ErrorDetail[] = [],
  ) {
    super(message, 409, code, details);
    this.name = "ConflictError";
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Not found", code = "NOT_FOUND") {
    super(message, 404, code);
    this.name = "NotFoundError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(
    message = "Authentication required",
    code = "UNAUTHORIZED",
    details: ErrorDetail[] = [],
  ) {
    super(message, 401, code, details);
    this.name = "UnauthorizedError";
  }
}

export class TooManyRequestsError extends AppError {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number, message = "Too many requests") {
    super(message, 429, "RATE_LIMITED");
    this.name = "TooManyRequestsError";
    this.retryAfterSeconds = Math.max(1, retryAfterSeconds);
  }
}

export class GoneError extends AppError {
  constructor(message = "Gone", code = "GONE") {
    super(message, 410, code);
    this.name = "GoneError";
  }
}

export class PayloadTooLargeError extends AppError {
  constructor(message = "Payload too large", code = "PAYLOAD_TOO_LARGE") {
    super(message, 413, code);
    this.name = "PayloadTooLargeError";
  }
}

export class UnsupportedMediaTypeError extends AppError {
  constructor(
    message = "Unsupported media type",
    code = "UNSUPPORTED_MEDIA_TYPE",
  ) {
    super(message, 415, code);
    this.name = "UnsupportedMediaTypeError";
  }
}
