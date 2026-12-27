import { ClientRepository } from "@/repository/client-repository";
import { NotFoundError } from "@/types/errors";
import type { CreateClientInput, UpdateClientInput } from "@/types/client";
import type { Client, Prisma } from "../../generated/prisma/client";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function serializeClient(client: Client) {
  return {
    id: client.id,
    contactName: client.contactName,
    companyName: client.companyName,
    email: client.email,
    phone: client.phone,
    billingAddress: client.billingAddress,
    defaultPaymentTermsDays: client.defaultPaymentTermsDays,
    isArchived: client.archivedAt !== null,
    archivedAt: client.archivedAt ? client.archivedAt.toISOString() : null,
    createdAt: client.createdAt.toISOString(),
    updatedAt: client.updatedAt.toISOString(),
  };
}

export class ClientService {
  static async listClients(input: {
    page: number;
    pageSize: number;
    search?: string;
    includeArchived: boolean;
  }) {
    const filters = {
      search: input.search,
      includeArchived: input.includeArchived,
    };
    const [clients, total] = await Promise.all([
      ClientRepository.findMany({
        ...filters,
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
      }),
      ClientRepository.count(filters),
    ]);
    return { clients, total };
  }

  static async archiveClient(id: string) {
    const client = await this.getClient(id);
    if (client.archivedAt) {
      return client;
    }
    return ClientRepository.archive(id);
  }

  static async getClient(id: string) {
    const client = await ClientRepository.findById(id);

    if (!client) {
      throw new NotFoundError("Client not found");
    }

    return client;
  }

  static createClient(
    input: CreateClientInput,
    tx?: Prisma.TransactionClient,
  ) {
    return ClientRepository.create(
      {
        contactName: input.contactName,
        companyName: input.companyName ?? null,
        email: normalizeEmail(input.email),
        phone: input.phone ?? null,
        billingAddress: input.billingAddress ?? null,
        defaultPaymentTermsDays: input.defaultPaymentTermsDays ?? 0,
      },
      tx,
    );
  }

  static async updateClient(id: string, input: UpdateClientInput) {
    await this.getClient(id);

    return ClientRepository.update(id, {
      contactName: input.contactName,
      companyName: input.companyName,
      email: input.email === undefined ? undefined : normalizeEmail(input.email),
      phone: input.phone,
      billingAddress: input.billingAddress,
      defaultPaymentTermsDays: input.defaultPaymentTermsDays,
    });
  }
}
