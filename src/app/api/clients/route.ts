import { handleError, validationError, zodError } from "@/lib/http";
import { ClientService } from "@/services/client-service";
import { createClientSchema } from "@/types/client";
import { NextRequest, NextResponse } from "next/server";

// GET/POST /api/clients router (controller) ==> handles request/response validation and formatting
// service ==> business logic, data manipulation, etc
// repository ==> data access layer, everything related to the database and prisma

export async function GET() {
  try {
    const clients = await ClientService.listClients();
    return NextResponse.json({ clients });
  } catch (error) {
    return handleError(error, "Failed to list clients");
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return validationError([{ path: "body", message: "Invalid JSON body" }]);
  }

  const parsedData = createClientSchema.safeParse(body);

  if (!parsedData.success) {
    return zodError(parsedData.error.issues);
  }

  try {
    const client = await ClientService.createClient(parsedData.data);
    return NextResponse.json({ client }, { status: 201 });
  } catch (error) {
    return handleError(error, "Failed to create client");
  }
}
