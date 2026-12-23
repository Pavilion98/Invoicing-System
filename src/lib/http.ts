import { Prisma } from "../../generated/prisma/client";
import { AppError } from "@/types/errors";
import { NextResponse } from "next/server";
import type { ZodIssue } from "zod";

export function validationError(details: Array<{ path: string; message: string }>) {
  return NextResponse.json(
    { error: "Validation failed", details },
    { status: 400 },
  );
}

export function zodError(issues: ZodIssue[]) {
  return validationError(
    issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
  );
}

export function handleError(error: unknown, fallbackMessage: string) {
  if (error instanceof AppError) {
    return NextResponse.json({ error: error.message }, { status: error.statusCode });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    if (error.code === "P2025") {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }
  }

  console.error(error);
  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
