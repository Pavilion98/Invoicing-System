import { prisma } from "@/lib/db";
import { beirutToday, dateOnly } from "@/lib/dates";
import { formatCents, parseMoneyToCents } from "@/lib/money";
import { serializeInvoice } from "@/services/invoice-service";

const invoiceInclude = {
  lineItems: { orderBy: { lineNumber: "asc" as const } },
  snapshot: true,
  payments: { include: { reversal: true } },
};

export class DashboardService {
  static async summary() {
    const invoices = await prisma.invoice.findMany({
      where: { lifecycle: "sent" },
      include: invoiceInclude,
    });
    const serialized = invoices.map(serializeInvoice);
    const outstanding = serialized.reduce(
      (sum, invoice) => sum + parseMoneyToCents(invoice.remainingBalance),
      0n,
    );
    const overdue = serialized
      .filter((invoice) => invoice.isOverdue)
      .reduce((sum, invoice) => sum + parseMoneyToCents(invoice.remainingBalance), 0n);

    const monthPrefix = beirutToday().slice(0, 7);
    const payments = await prisma.payment.findMany({
      include: { reversal: true },
    });
    const collected = payments
      .filter((payment) => !payment.reversal)
      .filter((payment) => dateOnly(payment.paymentDate).startsWith(monthPrefix))
      .reduce((sum, payment) => sum + payment.amountCents, 0n);

    return {
      totalOutstanding: formatCents(outstanding),
      totalOverdue: formatCents(overdue),
      collectedThisMonth: formatCents(collected),
      currencyCode: "USD",
      asOf: new Date().toISOString(),
    };
  }

  static async overdueInvoices(page: number, pageSize: number) {
    const invoices = await prisma.invoice.findMany({
      where: { lifecycle: "sent" },
      include: invoiceInclude,
    });
    const overdue = invoices
      .map(serializeInvoice)
      .filter((invoice) => invoice.isOverdue)
      .sort((left, right) => right.dueDate.localeCompare(left.dueDate) * -1);
    const start = (page - 1) * pageSize;
    return {
      data: overdue.slice(start, start + pageSize),
      total: overdue.length,
    };
  }

  static async upcomingRetainers() {
    const now = new Date();
    const until = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const billings = await prisma.retainerBilling.findMany({
      where: {
        scheduledFor: { gte: now, lte: until },
        status: "pending",
      },
      include: { retainer: { include: { client: true } } },
      orderBy: { scheduledFor: "asc" },
    });
    return billings.map((billing) => ({
      retainerId: billing.retainerId,
      clientId: billing.retainer.clientId,
      clientName: billing.retainer.client.contactName,
      scheduledFor: billing.scheduledFor.toISOString(),
      billingMonth: dateOnly(billing.billingMonth),
    }));
  }
}
