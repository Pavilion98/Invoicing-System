import { ClientService } from "@/services/client-service";
import { createClientSchema } from "@/types/client";
import { AppError } from "@/types/errors";
import { NextRequest, NextResponse } from "next/server";

// GET/POST /api/clients router (controller) ==> handles request/response validation and formatting
// service ==> business logic, data manipulation, etc
// repository ==> data access layer, everything related to the database and prisma

export async function GET() {
  try {
    const clients = await ClientService.listClients();
    return NextResponse.json({ clients });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Failed to list clients" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsedData = createClientSchema.safeParse(body);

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
    const client = await ClientService.createClient(parsedData.data);
    return NextResponse.json({ client }, { status: 201 });
  } catch (error) {
    if (error instanceof AppError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }

    console.error(error);
    return NextResponse.json({ error: "Failed to create client" }, { status: 500 });
  }
}
