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
