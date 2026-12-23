import { handleError, validationError, zodError } from "@/lib/http";
import { ClientService } from "@/services/client-service";
import { clientIdSchema, updateClientSchema } from "@/types/client";
import { NextRequest, NextResponse } from "next/server";

// GET/PATCH /api/clients/[id] router (controller) ==> handles request/response validation and formatting
// service ==> business logic, data manipulation, etc
// repository ==> data access layer, everything related to the database and prisma

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsedId = clientIdSchema.safeParse(id);

  if (!parsedId.success) {
    return validationError([{ path: "id", message: "id must be a valid UUID" }]);
  }

  try {
    const client = await ClientService.getClient(parsedId.data);
    return NextResponse.json({ client });
  } catch (error) {
    return handleError(error, "Failed to get client");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsedId = clientIdSchema.safeParse(id);

  if (!parsedId.success) {
    return validationError([{ path: "id", message: "id must be a valid UUID" }]);
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return validationError([{ path: "body", message: "Invalid JSON body" }]);
  }

  const parsedData = updateClientSchema.safeParse(body);

  if (!parsedData.success) {
    return zodError(parsedData.error.issues);
  }

  try {
    const client = await ClientService.updateClient(parsedId.data, parsedData.data);
    return NextResponse.json({ client });
  } catch (error) {
    return handleError(error, "Failed to update client");
  }
}
