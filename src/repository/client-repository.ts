import { prisma } from "@/lib/db";
import { isClientEmailUniqueViolation } from "@/lib/clients/email-unique";
import { UnprocessableError } from "@/types/errors";
import type { Prisma } from "../../generated/prisma/client";

type DbClient = Prisma.TransactionClient | typeof prisma;

function mapClientWriteError(error: unknown): never {
  if (isClientEmailUniqueViolation(error)) {
    throw new UnprocessableError(
      "A client with this email already exists",
      "EMAIL_ALREADY_IN_USE",
      [{ field: "email", issue: "Email is already in use" }],
    );
  }
  throw error;
}

export class ClientRepository {
  static findMany(db: DbClient = prisma) {
    return db.client.findMany({
      orderBy: { createdAt: "desc" },
    });
  }

  static findById(id: string, db: DbClient = prisma) {
    return db.client.findUnique({
      where: { id },
    });
  }

  static async create(data: Prisma.ClientCreateInput, db: DbClient = prisma) {
    try {
      return await db.client.create({ data });
    } catch (error) {
      mapClientWriteError(error);
    }
  }

  static async update(
    id: string,
    data: Prisma.ClientUpdateInput,
    db: DbClient = prisma,
  ) {
    try {
      return await db.client.update({
        where: { id },
        data,
      });
    } catch (error) {
      mapClientWriteError(error);
    }
  }
}
