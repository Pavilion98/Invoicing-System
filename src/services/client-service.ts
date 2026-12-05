import { ClientRepository } from "@/repository/client-repository";
import { NotFoundError } from "@/types/errors";
import type { CreateClientInput, UpdateClientInput } from "@/types/client";

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

// Service ==> business logic and data shaping. It never talks to HTTP, and it never writes SQL/Prisma calls itself.
export class ClientService {
  static listClients() {
    return ClientRepository.findMany();
  }

  static async getClient(id: string) {
    const client = await ClientRepository.findById(id);

    if (!client) {
      throw new NotFoundError("Client not found");
    }

    return client;
  }

  static createClient(input: CreateClientInput) {
    return ClientRepository.create({
      contactName: input.contactName,
      companyName: input.companyName ?? null,
      email: normalizeEmail(input.email),
      phone: input.phone ?? null,
      billingAddress: input.billingAddress ?? null,
      defaultPaymentTermsDays: input.defaultPaymentTermsDays ?? 0,
    });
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
