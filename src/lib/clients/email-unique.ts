import { Prisma } from "../../../generated/prisma/client";

const CLIENT_EMAIL_CONSTRAINTS = new Set(["clients_email_key", "email"]);

function collectConstraintHints(error: Prisma.PrismaClientKnownRequestError): string[] {
  const hints: string[] = [];
  const meta = error.meta ?? {};

  if (typeof meta.modelName === "string") {
    hints.push(meta.modelName);
  }

  if (typeof meta.target === "string") {
    hints.push(meta.target);
  }

  if (Array.isArray(meta.target)) {
    for (const item of meta.target) {
      if (typeof item === "string") {
        hints.push(item);
      }
    }
  }

  const driver = meta.driverAdapterError;
  if (driver && typeof driver === "object") {
    const cause = (driver as { cause?: unknown }).cause;
    if (cause && typeof cause === "object") {
      const constraint = (cause as { constraint?: unknown }).constraint;
      if (constraint && typeof constraint === "object") {
        const index = (constraint as { index?: unknown }).index;
        if (typeof index === "string") {
          hints.push(index);
        }
        const fields = (constraint as { fields?: unknown }).fields;
        if (Array.isArray(fields)) {
          for (const field of fields) {
            if (typeof field === "string") {
              hints.push(field);
            }
          }
        }
      }
      const table = (cause as { table?: unknown }).table;
      if (typeof table === "string") {
        hints.push(table);
      }
    }
  }

  return hints;
}

export function isClientEmailUniqueViolation(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) {
    return false;
  }

  if (error.code !== "P2002") {
    return false;
  }

  const hints = collectConstraintHints(error);
  const mentionsClient =
    hints.includes("Client") ||
    hints.includes("clients") ||
    hints.includes("clients_email_key");
  const mentionsEmail = hints.some((hint) => CLIENT_EMAIL_CONSTRAINTS.has(hint));

  return mentionsClient && mentionsEmail;
}
