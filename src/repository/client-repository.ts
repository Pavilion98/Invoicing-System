import { prisma } from "@/lib/db";
import type { Prisma } from "../../generated/prisma/client";

// Repository ==> data access layer. Everything related to the database and Prisma lives here.
export class ClientRepository {
  static findMany() {
    return prisma.client.findMany({
      orderBy: { createdAt: "desc" },
    });
  }

  static findById(id: string) {
    return prisma.client.findUnique({
      where: { id },
    });
  }

  static create(data: Prisma.ClientCreateInput) {
    return prisma.client.create({ data });
  }

  static update(id: string, data: Prisma.ClientUpdateInput) {
    return prisma.client.update({
      where: { id },
      data,
    });
  }
}
