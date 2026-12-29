import { createHappyStore, BASE_CLIENTS } from "@/prototype/fixtures/base";
import { IDS } from "@/prototype/fixtures/ids";
import { BOUNDARY_VALUES, LIMITS } from "@/prototype/fixtures/limits";
import type { Client, FixtureStore, Invoice, ScenarioName } from "@/prototype/types";

function cloneStore(store: FixtureStore): FixtureStore {
  return structuredClone(store);
}

function makeClient(index: number, overrides: Partial<Client> = {}): Client {
  const n = String(index).padStart(12, "0");
  return {
    id: `00000000-0000-4000-8000-${n}`,
    contactName: `Client ${index}`,
    companyName: `Company ${index}`,
    email: `client${index}@example.com`,
    phone: null,
    billingAddress: null,
    defaultPaymentTermsDays: 14,
    isArchived: false,
    archivedAt: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeInvoice(index: number, clientId: string): Invoice {
  const n = String(index).padStart(12, "0");
  return {
    id: `10000000-0000-4000-8000-${n}`,
    clientId,
    invoiceNumber: `INV-2026-${String(index).padStart(4, "0")}`,
    lifecycle: "sent",
    paymentState: "unpaid",
    isOverdue: index % 2 === 0,
    issueDate: "2026-06-01",
    dueDate: "2026-06-15",
    currencyCode: "USD",
    vatEnabled: false,
    vatRate: 0.11,
    subtotal: "10.00",
    vatAmount: "0.00",
    total: "10.00",
    netPaid: "0.00",
    remainingBalance: "10.00",
    notes: null,
    lineItems: [
      {
        id: `20000000-0000-4000-8000-${n}`,
        lineNumber: 1,
        description: `Line ${index}`,
        quantity: "1.000000",
        unitPrice: "10.00",
        lineTotal: "10.00",
        createdAt: "2026-06-01T00:00:00.000Z",
      },
    ],
    sentAt: "2026-06-01T08:00:00.000Z",
    sentToEmail: "client@example.com",
    pdfAvailable: true,
    voidedAt: null,
    createdAt: "2026-06-01T00:00:00.000Z",
    updatedAt: "2026-06-01T00:00:00.000Z",
    snapshot: null,
  };
}

export function createScenarioStore(name: ScenarioName): FixtureStore {
  const happy = createHappyStore();

  if (name === "happy") return happy;

  if (name === "empty") {
    return {
      ...cloneStore(happy),
      clients: [],
      invoices: [],
      payments: [],
      reminders: [],
      emailAttempts: [],
      alerts: [],
    };
  }

  if (name === "single") {
    const store = cloneStore(happy);
    store.clients = [store.clients[0]];
    store.invoices = [store.invoices[0]];
    store.payments = [];
    store.reminders = [];
    store.emailAttempts = [];
    store.alerts = [store.alerts[0]];
    return store;
  }

  if (name === "large-500") {
    const store = cloneStore(happy);
    store.clients = Array.from({ length: 500 }, (_, i) => makeClient(i + 1));
    store.invoices = Array.from({ length: 500 }, (_, i) =>
      makeInvoice(i + 1, store.clients[i].id),
    );
    store.alerts = Array.from({ length: 500 }, (_, i) => ({
      id: `30000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
      emailAttemptId: null,
      invoiceId: null,
      jobRunId: `40000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
      status: "open" as const,
      message: `Job alert ${i + 1}`,
      createdAt: "2026-12-01T00:00:00.000Z",
      dismissedAt: null,
      resolvedAt: null,
    }));
    return store;
  }

  if (name === "arabic") {
    const store = cloneStore(happy);
    store.clients = store.clients.map((client) =>
      client.id === IDS.clientArabic
        ? client
        : {
            ...client,
            contactName: "نور الدين",
            companyName: "مكتب حداد / Haddad Office",
            billingAddress: "طرابلس — Tripoli",
          },
    );
    return store;
  }

  if (name === "long-strings") {
    const store = cloneStore(happy);
    store.clients[0] = {
      ...store.clients[0],
      contactName: BOUNDARY_VALUES.contactNameValid,
      companyName: "C".repeat(LIMITS.companyNameMax),
      phone: BOUNDARY_VALUES.phoneValid,
      billingAddress: "Long address ".repeat(40),
    };
    store.settings.studioName = "S".repeat(LIMITS.studioNameMax);
    store.invoices[0].notes = "Long note ".repeat(80);
    store.alerts[0].message = "Alert message ".repeat(40);
    return store;
  }

  if (name === "nulls") {
    const store = cloneStore(happy);
    store.owner.lastLoginAt = null;
    store.settings.studioAddress = null;
    store.settings.studioPhone = null;
    store.settings.studioEmail = null;
    store.settings.vatNumber = null;
    store.settings.logo = null;
    store.settings.paymentInstructions = null;
    store.settings.senderName = null;
    store.settings.senderEmail = null;
    store.settings.replyToEmail = null;
    store.clients.push({
      id: IDS.clientNulls,
      contactName: "Null Fields Client",
      companyName: null,
      email: "nulls@example.com",
      phone: null,
      billingAddress: null,
      defaultPaymentTermsDays: 0,
      isArchived: false,
      archivedAt: null,
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });
    store.invoices[0].notes = null;
    store.invoices[0].invoiceNumber = null;
    store.invoices[0].snapshot = null;
    store.payments[0].note = null;
    store.payments[0].reversal = null;
    store.alerts[1].invoiceId = null;
    store.alerts[1].emailAttemptId = null;
    return store;
  }

  if (name === "orphans") {
    const store = cloneStore(happy);
    store.invoices.push({
      ...store.invoices[1],
      id: IDS.invoiceOrphan,
      clientId: "00000000-0000-4000-8000-999999999999",
      invoiceNumber: "INV-2026-0099",
    });
    store.payments.push({
      ...store.payments[0],
      id: "c9999999-9999-4999-8999-999999999999",
      invoiceId: "00000000-0000-4000-8000-888888888888",
    });
    return store;
  }

  if (name === "numeric-minmax") {
    const store = cloneStore(happy);
    store.clients[0].defaultPaymentTermsDays = BOUNDARY_VALUES.paymentTermsValidMin;
    store.invoices[0].lineItems[0].quantity = BOUNDARY_VALUES.quantityValid;
    store.invoices[0].lineItems[0].unitPrice = BOUNDARY_VALUES.moneyValidMin;
    store.invoices[0].lineItems[0].lineTotal = BOUNDARY_VALUES.moneyValidMin;
    store.invoices[0].subtotal = BOUNDARY_VALUES.moneyValidMin;
    store.invoices[0].vatAmount = BOUNDARY_VALUES.moneyValidMin;
    store.invoices[0].total = BOUNDARY_VALUES.moneyValidMin;
    store.invoices[2].total = BOUNDARY_VALUES.moneyValidMax;
    store.invoices[2].subtotal = BOUNDARY_VALUES.moneyValidMax;
    store.invoices[2].remainingBalance = BOUNDARY_VALUES.moneyValidMax;
    if (store.settings.logo) {
      store.settings.logo.sizeBytes = BOUNDARY_VALUES.logoValidMaxBytes;
    }
    return store;
  }

  if (name === "dates-extremes") {
    const store = cloneStore(happy);
    store.invoices[0].issueDate = BOUNDARY_VALUES.leapDayValid;
    store.invoices[0].dueDate = BOUNDARY_VALUES.yearStart;
    store.invoices[1].issueDate = BOUNDARY_VALUES.yearEnd;
    store.invoices[1].dueDate = BOUNDARY_VALUES.yearStart;
    store.payments[0].paymentDate = BOUNDARY_VALUES.leapDayValid;
    return store;
  }

  return cloneStore(happy);
}

export const INVALID_BOUNDARY_SAMPLES = {
  contactName: BOUNDARY_VALUES.contactNameInvalid,
  phone: BOUNDARY_VALUES.phoneInvalid,
  paymentTermsDays: BOUNDARY_VALUES.paymentTermsInvalid,
  quantity: BOUNDARY_VALUES.quantityInvalid,
  moneyOneDecimal: BOUNDARY_VALUES.moneyInvalidOneDecimal,
  moneyThreeDecimals: BOUNDARY_VALUES.moneyInvalidThreeDecimals,
  logoBytes: BOUNDARY_VALUES.logoInvalidBytes,
  pageSize: BOUNDARY_VALUES.pageSizeInvalid,
  leapDay: BOUNDARY_VALUES.leapDayInvalid,
} as const;

export const HAPPY_CLIENT_COUNT = BASE_CLIENTS.length;
