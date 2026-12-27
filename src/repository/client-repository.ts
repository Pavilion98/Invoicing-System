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
  static findMany(
    filters: {
      search?: string;
      includeArchived?: boolean;
      skip?: number;
      take?: number;
    } = {},
    db: DbClient = prisma,
  ) {
    const where: Prisma.ClientWhereInput = {};
    if (!filters.includeArchived) {
      where.archivedAt = null;
    }
    if (filters.search) {
      where.OR = [
        { contactName: { contains: filters.search, mode: "insensitive" } },
        { companyName: { contains: filters.search, mode: "insensitive" } },
        { email: { contains: filters.search, mode: "insensitive" } },
      ];
    }

    return db.client.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: filters.skip,
      take: filters.take,
    });
  }

  static count(
    filters: { search?: string; includeArchived?: boolean } = {},
    db: DbClient = prisma,
  ) {
    const where: Prisma.ClientWhereInput = {};
    if (!filters.includeArchived) {
      where.archivedAt = null;
    }
    if (filters.search) {
      where.OR = [
        { contactName: { contains: filters.search, mode: "insensitive" } },
        { companyName: { contains: filters.search, mode: "insensitive" } },
        { email: { contains: filters.search, mode: "insensitive" } },
      ];
    }
    return db.client.count({ where });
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

  static archive(id: string, db: DbClient = prisma) {
    return db.client.update({
      where: { id },
      data: { archivedAt: new Date() },
    });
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
