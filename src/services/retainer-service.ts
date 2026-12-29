import { prisma } from "@/lib/db";
import { dateOnly, parseDateOnly } from "@/lib/dates";
import { formatCents, parseMoneyToCents } from "@/lib/money";
import { ConflictError, NotFoundError } from "@/types/errors";

function serializeRetainer(retainer: {
  id: string;
  clientId: string;
  billingDay: number;
  startDate: Date;
  endDate: Date | null;
  vatEnabled: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  lineItems: Array<{
    id: string;
    lineNumber: number;
    description: string;
    quantity: { toString(): string };
    unitPriceCents: bigint;
  }>;
}) {
  return {
    id: retainer.id,
    clientId: retainer.clientId,
    billingDay: retainer.billingDay,
    startDate: dateOnly(retainer.startDate),
    endDate: retainer.endDate ? dateOnly(retainer.endDate) : null,
    vatEnabled: retainer.vatEnabled,
    vatRate: 0.11,
    isActive: retainer.isActive,
    lineItems: retainer.lineItems.map((line) => ({
      id: line.id,
      lineNumber: line.lineNumber,
      description: line.description,
      quantity: line.quantity.toString(),
      unitPrice: formatCents(line.unitPriceCents),
    })),
    createdAt: retainer.createdAt.toISOString(),
    updatedAt: retainer.updatedAt.toISOString(),
  };
}

export class RetainerService {
  static async list(active?: boolean) {
    const retainers = await prisma.retainer.findMany({
      where: active === undefined ? undefined : { isActive: active },
      include: { lineItems: { orderBy: { lineNumber: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
    return retainers.map(serializeRetainer);
  }

  static async get(id: string) {
    const retainer = await prisma.retainer.findUnique({
      where: { id },
      include: { lineItems: { orderBy: { lineNumber: "asc" } } },
    });
    if (!retainer) throw new NotFoundError("Retainer not found");
    return serializeRetainer(retainer);
  }

  static async create(
    input: {
      clientId: string;
      billingDay: number;
      startDate: string;
      endDate?: string | null;
      vatEnabled?: boolean;
      lineItems: Array<{ description: string; quantity: string; unitPrice: string }>;
    },
    ownerUserId: number,
  ) {
    const client = await prisma.client.findUnique({ where: { id: input.clientId } });
    if (!client) throw new NotFoundError("Client not found");
    if (client.archivedAt) {
      throw new ConflictError("Client is archived", "CLIENT_ARCHIVED");
    }
    const retainer = await prisma.retainer.create({
      data: {
        clientId: input.clientId,
        billingDay: input.billingDay,
        startDate: parseDateOnly(input.startDate),
        endDate: input.endDate ? parseDateOnly(input.endDate) : null,
        vatEnabled: input.vatEnabled ?? false,
        createdByUserId: ownerUserId,
        lineItems: {
          create: input.lineItems.map((line, index) => ({
            lineNumber: index + 1,
            description: line.description,
            quantity: line.quantity,
            unitPriceCents: parseMoneyToCents(line.unitPrice),
          })),
        },
      },
      include: { lineItems: { orderBy: { lineNumber: "asc" } } },
    });
    return serializeRetainer(retainer);
  }

  static async update(
    id: string,
    input: {
      billingDay?: number;
      startDate?: string;
      endDate?: string | null;
      vatEnabled?: boolean;
      isActive?: boolean;
      lineItems?: Array<{ description: string; quantity: string; unitPrice: string }>;
    },
  ) {
    await this.get(id);
    if (input.lineItems) {
      await prisma.retainerLineItem.deleteMany({ where: { retainerId: id } });
      await prisma.retainerLineItem.createMany({
        data: input.lineItems.map((line, index) => ({
          retainerId: id,
          lineNumber: index + 1,
          description: line.description,
          quantity: line.quantity,
          unitPriceCents: parseMoneyToCents(line.unitPrice),
        })),
      });
    }
    const retainer = await prisma.retainer.update({
      where: { id },
      data: {
        billingDay: input.billingDay,
        startDate: input.startDate ? parseDateOnly(input.startDate) : undefined,
        endDate:
          input.endDate === undefined
            ? undefined
            : input.endDate
              ? parseDateOnly(input.endDate)
              : null,
        vatEnabled: input.vatEnabled,
        isActive: input.isActive,
      },
      include: { lineItems: { orderBy: { lineNumber: "asc" } } },
    });
    return serializeRetainer(retainer);
  }

  static async pause(id: string) {
    await this.get(id);
    try {
      const pause = await prisma.retainerPause.create({
        data: { retainerId: id, pausedFrom: new Date() },
      });
      return {
        id: pause.id,
        pausedFrom: dateOnly(pause.pausedFrom),
        resumedOn: null,
        createdAt: pause.createdAt.toISOString(),
      };
    } catch {
      throw new ConflictError("Retainer already has an open pause", "PAUSE_ALREADY_OPEN");
    }
  }

  static async resume(id: string) {
    const pause = await prisma.retainerPause.findFirst({
      where: { retainerId: id, resumedOn: null },
    });
    if (!pause) {
      throw new ConflictError("Retainer is not paused", "RETAINER_NOT_PAUSED");
    }
    const updated = await prisma.retainerPause.update({
      where: { id: pause.id },
      data: { resumedOn: new Date() },
    });
    return {
      id: updated.id,
      pausedFrom: dateOnly(updated.pausedFrom),
      resumedOn: updated.resumedOn ? dateOnly(updated.resumedOn) : null,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  static async listBillings(id: string) {
    await this.get(id);
    const billings = await prisma.retainerBilling.findMany({
      where: { retainerId: id },
      include: { invoice: { select: { id: true } } },
      orderBy: { billingMonth: "desc" },
    });
    return billings.map((billing) => ({
      id: billing.id,
      retainerId: billing.retainerId,
      billingMonth: dateOnly(billing.billingMonth),
      scheduledFor: billing.scheduledFor.toISOString(),
      status:
        billing.status === "invoiceCreated" ? "invoice_created" : billing.status,
      processedAt: billing.processedAt ? billing.processedAt.toISOString() : null,
      invoiceId: billing.invoice?.id ?? null,
      skipReason: billing.skipReason,
    }));
  }
}
