import { ClientService } from "@/services/client-service";
import { clientIdSchema, updateClientSchema } from "@/types/client";
import { AppError } from "@/types/errors";
import { NextRequest, NextResponse } from "next/server";

// GET/PATCH /api/clients/[id] router (controller) ==> handles request/response validation and formatting
// service ==> business logic, data manipulation, etc
// repository ==> data access layer, everything related to the database and prisma

function invalidIdResponse() {
  return NextResponse.json({ error: "id must be a valid UUID" }, { status: 400 });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsedId = clientIdSchema.safeParse(id);

  if (!parsedId.success) {
    return invalidIdResponse();
  }

  try {
    const client = await ClientService.getClient(parsedId.data);
    return NextResponse.json({ client });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    console.error(error);
    return NextResponse.json({ error: "Failed to get client" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const parsedId = clientIdSchema.safeParse(id);

  if (!parsedId.success) {
    return invalidIdResponse();
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsedData = updateClientSchema.safeParse(body);

  if (!parsedData.success) {
    return NextResponse.json(
      {
        error: parsedData.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const client = await ClientService.updateClient(parsedId.data, parsedData.data);
    return NextResponse.json({ client });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    console.error(error);
    return NextResponse.json({ error: "Failed to update client" }, { status: 500 });
  }
}
