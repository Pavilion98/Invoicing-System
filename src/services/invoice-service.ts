import { prisma } from "@/lib/db";
import {
  addCalendarDays,
  beirutNineAmUtc,
  beirutToday,
  compareIsoDates,
  dateOnly,
  parseDateOnly,
} from "@/lib/dates";
import { getEmailProvider } from "@/lib/email/provider";
import {
  emailPurposeToApi,
  paymentMethodFromApi,
  paymentMethodToApi,
  reminderStageToApi,
} from "@/lib/invoices/enums";
import {
  formatCents,
  lineTotalCents,
  parseMoneyToCents,
  vatCents,
} from "@/lib/money";
import { buildInvoicePdf } from "@/lib/pdf/invoice-pdf";
import { readPrivateFile, storePrivateFile } from "@/lib/storage/files";
import { createOpaqueToken, hashOpaqueToken } from "@/lib/auth/tokens";
import {
  ConflictError,
  GoneError,
  NotFoundError,
  UnauthorizedError,
  UnprocessableError,
} from "@/types/errors";
import type {
  InvoiceCreateInput,
  InvoiceLineItemInput,
  InvoiceLineItemPatch,
  InvoiceUpdateInput,
  PaymentCreateInput,
} from "@/types/invoice";
import type { Prisma } from "../../generated/prisma/client";

type Tx = Prisma.TransactionClient;

const invoiceInclude = {
  lineItems: { orderBy: { lineNumber: "asc" as const } },
  snapshot: true,
  payments: { include: { reversal: true } },
};

function quantityString(value: Prisma.Decimal | string | number): string {
  return typeof value === "string" ? value : value.toString();
}

function netPaidCents(
  payments: Array<{ amountCents: bigint; reversal: unknown | null }>,
) {
  return payments
    .filter((payment) => !payment.reversal)
    .reduce((sum, payment) => sum + payment.amountCents, 0n);
}

function paymentState(total: bigint, netPaid: bigint) {
  if (netPaid <= 0n) return "unpaid" as const;
  if (netPaid >= total) return "paid" as const;
  return "partially_paid" as const;
}

export function serializeInvoice(
  invoice: Prisma.InvoiceGetPayload<{ include: typeof invoiceInclude }>,
) {
  const netPaid = netPaidCents(invoice.payments);
  const remaining = invoice.totalCents - netPaid;
  const due = dateOnly(invoice.dueDate);
  const overdue =
    invoice.lifecycle === "sent" &&
    remaining > 0n &&
    compareIsoDates(beirutToday(), due) > 0;

  return {
    id: invoice.id,
    clientId: invoice.clientId,
    invoiceNumber: invoice.invoiceNumber,
    lifecycle: invoice.lifecycle,
    paymentState: paymentState(invoice.totalCents, netPaid),
    isOverdue: overdue,
    issueDate: dateOnly(invoice.issueDate),
    dueDate: due,
    currencyCode: "USD",
    vatEnabled: invoice.vatEnabled,
    vatRate: 0.11,
    subtotal: formatCents(invoice.subtotalCents),
    vatAmount: formatCents(invoice.vatCents),
    total: formatCents(invoice.totalCents),
    netPaid: formatCents(netPaid),
    remainingBalance: formatCents(remaining < 0n ? 0n : remaining),
    notes: invoice.notes,
    lineItems: invoice.lineItems.map((line) => ({
      id: line.id,
      lineNumber: line.lineNumber,
      description: line.description,
      quantity: quantityString(line.quantity),
      unitPrice: formatCents(line.unitPriceCents),
      lineTotal: formatCents(line.lineTotalCents),
      createdAt: line.createdAt.toISOString(),
    })),
    sentAt: invoice.sentAt ? invoice.sentAt.toISOString() : null,
    sentToEmail: invoice.sentToEmail,
    pdfAvailable: Boolean(invoice.sentPdfStorageKey),
    voidedAt: invoice.voidedAt ? invoice.voidedAt.toISOString() : null,
    createdAt: invoice.createdAt.toISOString(),
    updatedAt: invoice.updatedAt.toISOString(),
    snapshot: invoice.snapshot
      ? {
          studioName: invoice.snapshot.studioName,
          studioAddress: invoice.snapshot.studioAddress,
          studioPhone: invoice.snapshot.studioPhone,
          studioEmail: invoice.snapshot.studioEmail,
          studioVatNumber: invoice.snapshot.studioVatNumber,
          paymentInstructions: invoice.snapshot.paymentInstructions,
          clientContactName: invoice.snapshot.clientContactName,
          clientCompanyName: invoice.snapshot.clientCompanyName,
          clientEmail: invoice.snapshot.clientEmail,
          clientPhone: invoice.snapshot.clientPhone,
          clientBillingAddress: invoice.snapshot.clientBillingAddress,
          logoAvailable: Boolean(invoice.snapshot.studioLogoStorageKey),
          snapshotCreatedAt: invoice.snapshot.snapshotCreatedAt.toISOString(),
        }
      : null,
  };
}

function computeLines(lineItems: InvoiceLineItemInput[]) {
  return lineItems.map((line, index) => {
    const unitPriceCents = parseMoneyToCents(line.unitPrice);
    return {
      lineNumber: index + 1,
      description: line.description,
      quantity: line.quantity,
      unitPriceCents,
      lineTotalCents: lineTotalCents(line.quantity, unitPriceCents),
    };
  });
}

function totals(lines: Array<{ lineTotalCents: bigint }>, vatEnabled: boolean) {
  const subtotalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0n);
  const vat = vatCents(subtotalCents, vatEnabled);
  return {
    subtotalCents,
    vatCents: vat,
    totalCents: subtotalCents + vat,
  };
}

async function loadInvoice(id: string, db: Tx | typeof prisma = prisma) {
  const invoice = await db.invoice.findUnique({
    where: { id },
    include: invoiceInclude,
  });
  if (!invoice) {
    throw new NotFoundError("Invoice not found");
  }
  return invoice;
}

async function lockInvoice(tx: Tx, invoiceId: string) {
  const rows = await tx.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM invoices WHERE id = ${invoiceId}::uuid FOR UPDATE
  `;
  if (!rows[0]) {
    throw new NotFoundError("Invoice not found");
  }
}

async function recalculateInvoice(tx: Tx, invoiceId: string) {
  const invoice = await tx.invoice.findUniqueOrThrow({
    where: { id: invoiceId },
    include: { lineItems: true },
  });
  const computed = totals(
    invoice.lineItems.map((line) => ({ lineTotalCents: line.lineTotalCents })),
    invoice.vatEnabled,
  );
  await tx.invoice.update({
    where: { id: invoiceId },
    data: computed,
  });
}

export async function processEmailAttempt(attemptId: string) {
  const attempt = await prisma.emailAttempt.findUnique({
    where: { id: attemptId },
    include: { invoice: true },
  });
  if (!attempt || attempt.status !== "queued") {
    return attempt;
  }

  let attachment;
  if (attempt.attachmentStorageKey) {
    try {
      attachment = {
        filename: `${attempt.invoice.invoiceNumber ?? "invoice"}.pdf`,
        contentType: "application/pdf",
        bytes: await readPrivateFile(attempt.attachmentStorageKey),
      };
    } catch {
      attachment = undefined;
    }
  }

  const result = await getEmailProvider().send({
    to: attempt.recipientEmail,
    subject: attempt.subject,
    text: attempt.body ?? "",
    fromName: attempt.senderName,
    fromEmail: attempt.senderEmail,
    replyTo: attempt.replyToEmail,
    attachment,
  });

  if (result.outcome === "accepted") {
    return prisma.emailAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "accepted",
        acceptedAt: new Date(),
        providerName: result.providerName,
        providerMessageId: result.providerMessageId,
      },
    });
  }

  const failed = await prisma.emailAttempt.update({
    where: { id: attempt.id },
    data: {
      status: "failed",
      providerName: result.providerName,
      failureCode: result.code,
      failureMessage: result.message,
    },
  });

  await prisma.operationalAlert.upsert({
    where: { emailAttemptId: failed.id },
    create: {
      emailAttemptId: failed.id,
      status: "open",
      message:
        result.outcome === "unknown"
          ? "Email provider outcome is unknown; do not resend automatically."
          : `Email delivery failed: ${result.message}`,
    },
    update: {},
  });

  await prisma.invoiceEvent.create({
    data: {
      invoiceId: failed.invoiceId,
      emailAttemptId: failed.id,
      eventType: "emailAttemptFailed",
      details: { code: result.code, outcome: result.outcome },
    },
  });

  return failed;
}

export function serializeEmailAttempt(attempt: {
  id: string;
  invoiceId: string;
  reminderDeliveryId: string | null;
  purpose: "invoiceInitial" | "invoiceResend" | "reminder";
  recipientEmail: string;
  subject: string;
  status: "queued" | "accepted" | "failed";
  attemptedAt: Date;
  acceptedAt: Date | null;
  providerMessageId: string | null;
  failureCode: string | null;
  failureMessage: string | null;
}) {
  return {
    id: attempt.id,
    invoiceId: attempt.invoiceId,
    reminderDeliveryId: attempt.reminderDeliveryId,
    purpose: emailPurposeToApi(attempt.purpose),
    recipientEmail: attempt.recipientEmail,
    subject: attempt.subject,
    status: attempt.status,
    attemptedAt: attempt.attemptedAt.toISOString(),
    acceptedAt: attempt.acceptedAt ? attempt.acceptedAt.toISOString() : null,
    providerMessageId: attempt.providerMessageId,
    failureCode: attempt.failureCode,
    failureMessage: attempt.failureMessage,
  };
}

export class InvoiceService {
  static async list(input: {
    page: number;
    pageSize: number;
    clientId?: string;
    lifecycle?: "draft" | "sent" | "void";
    paymentState?: "unpaid" | "partially_paid" | "paid";
    overdue?: boolean;
    fromIssueDate?: string;
    toIssueDate?: string;
  }) {
    const where: Prisma.InvoiceWhereInput = {};
    if (input.clientId) where.clientId = input.clientId;
    if (input.lifecycle) where.lifecycle = input.lifecycle;
    if (input.fromIssueDate || input.toIssueDate) {
      where.issueDate = {
        gte: input.fromIssueDate ? parseDateOnly(input.fromIssueDate) : undefined,
        lte: input.toIssueDate ? parseDateOnly(input.toIssueDate) : undefined,
      };
    }

    const invoices = await prisma.invoice.findMany({
      where,
      include: invoiceInclude,
      orderBy: { createdAt: "desc" },
    });
    const serialized = invoices
      .map(serializeInvoice)
      .filter((invoice) =>
        input.paymentState ? invoice.paymentState === input.paymentState : true,
      )
      .filter((invoice) =>
        input.overdue === undefined ? true : invoice.isOverdue === input.overdue,
      );

    const total = serialized.length;
    const start = (input.page - 1) * input.pageSize;
    return {
      data: serialized.slice(start, start + input.pageSize),
      total,
    };
  }

  static async get(id: string) {
    return serializeInvoice(await loadInvoice(id));
  }

  static async createDraft(input: InvoiceCreateInput, ownerUserId: number, tx: Tx) {
    const client = await tx.client.findUnique({ where: { id: input.clientId } });
    if (!client) {
      throw new NotFoundError("Client not found");
    }
    if (client.archivedAt) {
      throw new ConflictError("Client is archived", "CLIENT_ARCHIVED");
    }

    const dueDate =
      input.dueDate ??
      addCalendarDays(input.issueDate, client.defaultPaymentTermsDays);
    if (compareIsoDates(dueDate, input.issueDate) < 0) {
      throw new UnprocessableError("Validation failed", "VALIDATION_ERROR", [
        { field: "dueDate", issue: "dueDate cannot be before issueDate" },
      ]);
    }

    const lines = computeLines(input.lineItems);
    const computed = totals(lines, input.vatEnabled ?? false);
    const invoice = await tx.invoice.create({
      data: {
        clientId: client.id,
        lifecycle: "draft",
        issueDate: parseDateOnly(input.issueDate),
        dueDate: parseDateOnly(dueDate),
        currencyCode: "USD",
        vatEnabled: input.vatEnabled ?? false,
        vatRateBasisPoints: 1100,
        notes: input.notes ?? null,
        createdByUserId: ownerUserId,
        ...computed,
        lineItems: {
          create: lines,
        },
      },
    });

    await tx.invoiceEvent.create({
      data: {
        invoiceId: invoice.id,
        actorUserId: ownerUserId,
        eventType: "invoiceCreated",
      },
    });

    return serializeInvoice(await loadInvoice(invoice.id, tx));
  }

  static async updateDraft(id: string, input: InvoiceUpdateInput) {
    return prisma.$transaction(async (tx) => {
      await lockInvoice(tx, id);
      const invoice = await loadInvoice(id, tx);
      if (invoice.lifecycle !== "draft") {
        throw new ConflictError("Only draft invoices can be updated", "INVOICE_NOT_DRAFT");
      }

      if (input.clientId) {
        const client = await tx.client.findUnique({ where: { id: input.clientId } });
        if (!client) throw new NotFoundError("Client not found");
        if (client.archivedAt) {
          throw new ConflictError("Client is archived", "CLIENT_ARCHIVED");
        }
      }

      const issueDate = input.issueDate ?? dateOnly(invoice.issueDate);
      const dueDate = input.dueDate ?? dateOnly(invoice.dueDate);
      if (compareIsoDates(dueDate, issueDate) < 0) {
        throw new UnprocessableError("Validation failed", "VALIDATION_ERROR", [
          { field: "dueDate", issue: "dueDate cannot be before issueDate" },
        ]);
      }

      await tx.invoice.update({
        where: { id },
        data: {
          clientId: input.clientId,
          issueDate: input.issueDate ? parseDateOnly(input.issueDate) : undefined,
          dueDate: input.dueDate ? parseDateOnly(input.dueDate) : undefined,
          vatEnabled: input.vatEnabled,
          notes: input.notes,
        },
      });
      await recalculateInvoice(tx, id);
      return serializeInvoice(await loadInvoice(id, tx));
    });
  }

  static async addLineItem(invoiceId: string, input: InvoiceLineItemInput) {
    return prisma.$transaction(async (tx) => {
      await lockInvoice(tx, invoiceId);
      const invoice = await loadInvoice(invoiceId, tx);
      if (invoice.lifecycle !== "draft") {
        throw new ConflictError("Only draft invoices can be edited", "INVOICE_NOT_DRAFT");
      }
      const unitPriceCents = parseMoneyToCents(input.unitPrice);
      const line = await tx.invoiceLineItem.create({
        data: {
          invoiceId,
          lineNumber: invoice.lineItems.length + 1,
          description: input.description,
          quantity: input.quantity,
          unitPriceCents,
          lineTotalCents: lineTotalCents(input.quantity, unitPriceCents),
        },
      });
      await recalculateInvoice(tx, invoiceId);
      return {
        id: line.id,
        lineNumber: line.lineNumber,
        description: line.description,
        quantity: quantityString(line.quantity),
        unitPrice: formatCents(line.unitPriceCents),
        lineTotal: formatCents(line.lineTotalCents),
        createdAt: line.createdAt.toISOString(),
      };
    });
  }

  static async updateLineItem(
    invoiceId: string,
    lineItemId: string,
    input: InvoiceLineItemPatch,
  ) {
    return prisma.$transaction(async (tx) => {
      await lockInvoice(tx, invoiceId);
      const invoice = await loadInvoice(invoiceId, tx);
      if (invoice.lifecycle !== "draft") {
        throw new ConflictError("Only draft invoices can be edited", "INVOICE_NOT_DRAFT");
      }
      const existing = invoice.lineItems.find((line) => line.id === lineItemId);
      if (!existing) throw new NotFoundError("Line item not found");

      const quantity = input.quantity ?? quantityString(existing.quantity);
      const unitPriceCents = input.unitPrice
        ? parseMoneyToCents(input.unitPrice)
        : existing.unitPriceCents;
      const line = await tx.invoiceLineItem.update({
        where: { id: lineItemId },
        data: {
          description: input.description,
          quantity,
          unitPriceCents,
          lineTotalCents: lineTotalCents(quantity, unitPriceCents),
        },
      });
      await recalculateInvoice(tx, invoiceId);
      return {
        id: line.id,
        lineNumber: line.lineNumber,
        description: line.description,
        quantity: quantityString(line.quantity),
        unitPrice: formatCents(line.unitPriceCents),
        lineTotal: formatCents(line.lineTotalCents),
        createdAt: line.createdAt.toISOString(),
      };
    });
  }

  static async deleteLineItem(invoiceId: string, lineItemId: string) {
    await prisma.$transaction(async (tx) => {
      await lockInvoice(tx, invoiceId);
      const invoice = await loadInvoice(invoiceId, tx);
      if (invoice.lifecycle !== "draft") {
        throw new ConflictError("Only draft invoices can be edited", "INVOICE_NOT_DRAFT");
      }
      if (invoice.lineItems.length <= 1) {
        throw new ConflictError(
          "An invoice must keep at least one line item",
          "LAST_LINE_ITEM",
        );
      }
      const existing = invoice.lineItems.find((line) => line.id === lineItemId);
      if (!existing) throw new NotFoundError("Line item not found");
      await tx.invoiceLineItem.delete({ where: { id: lineItemId } });
      const remaining = invoice.lineItems
        .filter((line) => line.id !== lineItemId)
        .sort((a, b) => a.lineNumber - b.lineNumber);
      for (const [index, line] of remaining.entries()) {
        await tx.invoiceLineItem.update({
          where: { id: line.id },
          data: { lineNumber: index + 1 },
        });
      }
      await recalculateInvoice(tx, invoiceId);
    });
  }

  static async send(invoiceId: string, ownerUserId: number) {
    const issued = await prisma.$transaction(async (tx) => {
      await lockInvoice(tx, invoiceId);
      const invoice = await tx.invoice.findUnique({
        where: { id: invoiceId },
        include: {
          client: true,
          lineItems: { orderBy: { lineNumber: "asc" } },
        },
      });
      if (!invoice) throw new NotFoundError("Invoice not found");
      if (invoice.lifecycle !== "draft" || invoice.invoiceNumber) {
        throw new ConflictError("Invoice is already issued", "INVOICE_ALREADY_ISSUED");
      }
      if (invoice.lineItems.length < 1) {
        throw new UnprocessableError("Invoice must have at least one line item");
      }

      const settings = await tx.studioSetting.findUnique({ where: { id: 1 } });
      if (!settings) throw new NotFoundError("Studio settings not found");

      const year = Number(dateOnly(invoice.issueDate).slice(0, 4));
      const counter = await tx.$queryRaw<Array<{ last_sequence: number }>>`
        INSERT INTO invoice_number_counters (calendar_year, last_sequence, updated_at)
        VALUES (${year}, 1, clock_timestamp())
        ON CONFLICT (calendar_year)
        DO UPDATE SET
          last_sequence = invoice_number_counters.last_sequence + 1,
          updated_at = clock_timestamp()
        RETURNING last_sequence
      `;
      const sequence = counter[0]?.last_sequence ?? 1;
      const invoiceNumber = `INV-${year}-${String(sequence).padStart(4, "0")}`;

      await tx.invoiceSnapshot.create({
        data: {
          invoiceId,
          studioName: settings.studioName,
          studioAddress: settings.studioAddress,
          studioPhone: settings.studioPhone,
          studioEmail: settings.studioEmail,
          studioVatNumber: settings.vatNumber,
          studioLogoStorageKey: settings.logoStorageKey,
          paymentInstructions: settings.paymentInstructions,
          clientContactName: invoice.client.contactName,
          clientCompanyName: invoice.client.companyName,
          clientEmail: invoice.client.email,
          clientPhone: invoice.client.phone,
          clientBillingAddress: invoice.client.billingAddress,
        },
      });

      const pdf = buildInvoicePdf([
        settings.studioName,
        `Invoice ${invoiceNumber}`,
        invoice.client.contactName,
        `Total ${formatCents(invoice.totalCents)} USD`,
      ]);
      const stored = await storePrivateFile(`invoices/${invoiceId}.pdf`, pdf);

      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          lifecycle: "sent",
          invoiceNumber,
          sentAt: new Date(),
          sentToEmail: invoice.client.email,
          sentPdfStorageKey: stored.key,
          sentPdfSha256: stored.sha256,
          sentPdfGeneratedAt: new Date(),
        },
      });

      const due = dateOnly(invoice.dueDate);
      const stages = [
        { stage: "beforeDue3Days" as const, date: addCalendarDays(due, -3) },
        { stage: "dueDate" as const, date: due },
        { stage: "afterDue7Days" as const, date: addCalendarDays(due, 7) },
        { stage: "afterDue14Days" as const, date: addCalendarDays(due, 14) },
      ];
      const now = new Date();
      for (const item of stages) {
        const scheduledFor = beirutNineAmUtc(item.date);
        await tx.reminderDelivery.create({
          data: {
            invoiceId,
            stage: item.stage,
            scheduledFor,
            status: scheduledFor < now ? "skipped" : "pending",
            skippedAt: scheduledFor < now ? now : null,
            skipReason: scheduledFor < now ? "Stage already passed at issue time" : null,
          },
        });
      }

      const attempt = await tx.emailAttempt.create({
        data: {
          invoiceId,
          purpose: "invoiceInitial",
          recipientEmail: invoice.client.email,
          senderName: settings.senderName,
          senderEmail: settings.senderEmail,
          replyToEmail: settings.replyToEmail,
          subject: `Invoice ${invoiceNumber} from ${settings.studioName}`,
          body: `Please find invoice ${invoiceNumber} attached.`,
          attachmentStorageKey: stored.key,
          status: "queued",
        },
      });

      await tx.invoiceEvent.create({
        data: {
          invoiceId,
          actorUserId: ownerUserId,
          eventType: "invoiceSent",
        },
      });

      return attempt.id;
    });

    const attempt = await processEmailAttempt(issued);
    return {
      invoice: await this.get(invoiceId),
      emailAttempt: serializeEmailAttempt(attempt!),
    };
  }

  static async enqueueResend(
    invoiceId: string,
    recipientEmail: string | undefined,
    tx: Tx,
  ) {
    const invoice = await tx.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) throw new NotFoundError("Invoice not found");
    if (invoice.lifecycle !== "sent" || !invoice.sentPdfStorageKey) {
      throw new ConflictError("Only sent invoices can be resent", "INVOICE_NOT_SENT");
    }

    const settings = await tx.studioSetting.findUnique({ where: { id: 1 } });
    const attempt = await tx.emailAttempt.create({
      data: {
        invoiceId,
        purpose: "invoiceResend",
        recipientEmail: (recipientEmail ?? invoice.sentToEmail ?? "").toLowerCase(),
        senderName: settings?.senderName,
        senderEmail: settings?.senderEmail,
        replyToEmail: settings?.replyToEmail,
        subject: `Invoice ${invoice.invoiceNumber}`,
        body: `Please find invoice ${invoice.invoiceNumber} attached.`,
        attachmentStorageKey: invoice.sentPdfStorageKey,
        status: "queued",
      },
    });
    await tx.invoiceEvent.create({
      data: {
        invoiceId,
        eventType: "invoiceResent",
      },
    });
    return serializeEmailAttempt(attempt);
  }

  static async createPdfAccessLink(invoiceId: string) {
    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice) throw new NotFoundError("Invoice not found");
    if (!invoice.sentPdfStorageKey) {
      throw new ConflictError("Invoice PDF is not available", "PDF_NOT_AVAILABLE");
    }
    const token = createOpaqueToken();
    const rows = await prisma.$queryRaw<Array<{ expires_at: Date }>>`
      INSERT INTO invoice_pdf_access_tokens (
        id, invoice_id, token_hash, expires_at, created_at
      )
      VALUES (
        gen_random_uuid(),
        ${invoiceId}::uuid,
        ${hashOpaqueToken(token)},
        clock_timestamp() + INTERVAL '10 minutes',
        clock_timestamp()
      )
      RETURNING expires_at
    `;
    const base = process.env.APP_BASE_URL ?? "http://localhost:3000";
    return {
      url: `${base}/api/v1/invoices/${invoiceId}/pdf?accessToken=${token}`,
      expiresAt: rows[0].expires_at.toISOString(),
    };
  }

  static async downloadPdf(invoiceId: string, accessToken: string | null) {
    if (!accessToken || accessToken.length < 32) {
      throw new UnauthorizedError("Invalid PDF access token");
    }

    const tokenHash = hashOpaqueToken(accessToken);
    const existing = await prisma.invoicePdfAccessToken.findUnique({
      where: { tokenHash },
    });
    if (!existing) {
      throw new UnauthorizedError("Invalid PDF access token");
    }
    if (existing.invoiceId !== invoiceId) {
      throw new NotFoundError("Invoice not found");
    }

    const redeemed = await prisma.$queryRaw<Array<{ invoice_id: string }>>`
      UPDATE invoice_pdf_access_tokens
      SET redeemed_at = clock_timestamp()
      WHERE token_hash = ${tokenHash}
        AND invoice_id = ${invoiceId}::uuid
        AND redeemed_at IS NULL
        AND expires_at > clock_timestamp()
      RETURNING invoice_id
    `;
    if (!redeemed[0]) {
      throw new GoneError("PDF access token is expired or already used");
    }

    const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
    if (!invoice?.sentPdfStorageKey) {
      throw new NotFoundError("Invoice PDF not found");
    }
    const bytes = await readPrivateFile(invoice.sentPdfStorageKey);
    return {
      bytes,
      filename: `${invoice.invoiceNumber ?? "invoice"}.pdf`,
    };
  }

  static async listPayments(invoiceId: string) {
    const invoice = await loadInvoice(invoiceId);
    const serialized = serializeInvoice(invoice);
    return {
      data: invoice.payments.map((payment) => ({
        id: payment.id,
        invoiceId: payment.invoiceId,
        amount: formatCents(payment.amountCents),
        paymentDate: dateOnly(payment.paymentDate),
        method: paymentMethodToApi(payment.method),
        note: payment.note,
        isReversed: Boolean(payment.reversal),
        recordedAt: payment.recordedAt.toISOString(),
        reversal: payment.reversal
          ? {
              id: payment.reversal.id,
              paymentId: payment.reversal.paymentId,
              reversedAt: payment.reversal.reversedAt.toISOString(),
              reason: payment.reversal.reason,
            }
          : null,
      })),
      invoiceBalance: {
        total: serialized.total,
        netPaid: serialized.netPaid,
        remainingBalance: serialized.remainingBalance,
        paymentState: serialized.paymentState,
      },
    };
  }

  static async recordPayment(
    invoiceId: string,
    input: PaymentCreateInput,
    ownerUserId: number,
  ) {
    return prisma.$transaction(async (tx) => {
      await lockInvoice(tx, invoiceId);
      const invoice = await loadInvoice(invoiceId, tx);
      if (invoice.lifecycle !== "sent") {
        throw new ConflictError(
          "Payments can only be recorded against sent invoices",
          "INVOICE_NOT_SENT",
        );
      }
      const amountCents = parseMoneyToCents(input.amount);
      if (amountCents <= 0n) {
        throw new UnprocessableError("Validation failed", "VALIDATION_ERROR", [
          { field: "amount", issue: "Amount must be greater than zero" },
        ]);
      }
      const remaining =
        invoice.totalCents - netPaidCents(invoice.payments);
      if (amountCents > remaining) {
        throw new UnprocessableError("Payment exceeds remaining balance", "OVERPAYMENT", [
          { field: "amount", issue: "Amount exceeds remaining balance" },
        ]);
      }
      const payment = await tx.payment.create({
        data: {
          invoiceId,
          amountCents,
          paymentDate: parseDateOnly(input.paymentDate),
          method: paymentMethodFromApi(input.method),
          recordedByUserId: ownerUserId,
          note: input.note ?? null,
        },
      });
      await tx.invoiceEvent.create({
        data: {
          invoiceId,
          actorUserId: ownerUserId,
          paymentId: payment.id,
          eventType: "paymentRecorded",
        },
      });
      return {
        id: payment.id,
        invoiceId: payment.invoiceId,
        amount: formatCents(payment.amountCents),
        paymentDate: dateOnly(payment.paymentDate),
        method: paymentMethodToApi(payment.method),
        note: payment.note,
        isReversed: false,
        recordedAt: payment.recordedAt.toISOString(),
        reversal: null,
      };
    });
  }

  static async reversePayment(
    paymentId: string,
    reason: string | null | undefined,
    ownerUserId: number,
  ) {
    return prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId },
        include: { reversal: true },
      });
      if (!payment) throw new NotFoundError("Payment not found");
      await lockInvoice(tx, payment.invoiceId);
      if (payment.reversal) {
        throw new ConflictError("Payment has already been reversed", "PAYMENT_ALREADY_REVERSED");
      }
      const reversal = await tx.paymentReversal.create({
        data: {
          paymentId,
          reversedByUserId: ownerUserId,
          reason: reason ?? null,
        },
      });
      await tx.invoiceEvent.create({
        data: {
          invoiceId: payment.invoiceId,
          actorUserId: ownerUserId,
          paymentId,
          eventType: "paymentReversed",
        },
      });
      const invoice = serializeInvoice(await loadInvoice(payment.invoiceId, tx));
      return {
        reversal: {
          id: reversal.id,
          paymentId,
          reversedAt: reversal.reversedAt.toISOString(),
          reason: reversal.reason,
        },
        invoiceBalance: {
          total: invoice.total,
          netPaid: invoice.netPaid,
          remainingBalance: invoice.remainingBalance,
          paymentState: invoice.paymentState,
        },
      };
    });
  }

  static async voidInvoice(
    invoiceId: string,
    reason: string | null | undefined,
    ownerUserId: number,
  ) {
    return prisma.$transaction(async (tx) => {
      await lockInvoice(tx, invoiceId);
      const invoice = await loadInvoice(invoiceId, tx);
      if (invoice.lifecycle !== "sent") {
        throw new ConflictError("Only sent invoices can be voided", "INVOICE_NOT_SENT");
      }
      if (invoice.payments.some((payment) => !payment.reversal)) {
        throw new ConflictError(
          "Invoice has unreversed payments",
          "INVOICE_HAS_UNREVERSED_PAYMENTS",
        );
      }
      await tx.invoice.update({
        where: { id: invoiceId },
        data: {
          lifecycle: "void",
          voidedAt: new Date(),
          voidedByUserId: ownerUserId,
          voidReason: reason ?? null,
        },
      });
      await tx.reminderDelivery.updateMany({
        where: { invoiceId, status: { in: ["pending", "processing"] } },
        data: { status: "cancelled", cancelledAt: new Date() },
      });
      await tx.invoiceEvent.create({
        data: {
          invoiceId,
          actorUserId: ownerUserId,
          eventType: "invoiceVoided",
        },
      });
      return serializeInvoice(await loadInvoice(invoiceId, tx));
    });
  }

  static async listReminders(invoiceId: string) {
    await loadInvoice(invoiceId);
    const reminders = await prisma.reminderDelivery.findMany({
      where: { invoiceId },
      orderBy: { scheduledFor: "asc" },
    });
    return reminders.map((reminder) => ({
      id: reminder.id,
      invoiceId: reminder.invoiceId,
      stage: reminderStageToApi(reminder.stage),
      scheduledFor: reminder.scheduledFor.toISOString(),
      status: reminder.status,
      sentAt: reminder.sentAt ? reminder.sentAt.toISOString() : null,
      skipReason: reminder.skipReason,
    }));
  }

  static async listEmailAttempts(invoiceId: string) {
    await loadInvoice(invoiceId);
    const attempts = await prisma.emailAttempt.findMany({
      where: { invoiceId },
      orderBy: { attemptedAt: "asc" },
    });
    return attempts.map(serializeEmailAttempt);
  }

  static async listEvents(invoiceId: string) {
    await loadInvoice(invoiceId);
    const events = await prisma.invoiceEvent.findMany({
      where: { invoiceId },
      orderBy: { occurredAt: "asc" },
    });
    return events.map((event) => ({
      id: event.id,
      invoiceId: event.invoiceId,
      eventType: event.eventType.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`),
      paymentId: event.paymentId,
      emailAttemptId: event.emailAttemptId,
      occurredAt: event.occurredAt.toISOString(),
      details: event.details,
    }));
  }

  static async listClientInvoices(
    clientId: string,
    page: number,
    pageSize: number,
  ) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) throw new NotFoundError("Client not found");
    const invoices = await prisma.invoice.findMany({
      where: { clientId },
      include: invoiceInclude,
      orderBy: { createdAt: "desc" },
    });
    const serialized = invoices.map(serializeInvoice);
    const unpaid = serialized
      .filter((invoice) => invoice.lifecycle === "sent")
      .reduce((sum, invoice) => sum + parseMoneyToCents(invoice.remainingBalance), 0n);
    const start = (page - 1) * pageSize;
    return {
      data: serialized.slice(start, start + pageSize),
      total: serialized.length,
      totalUnpaidBalance: formatCents(unpaid),
    };
  }
}
