export type Money = string;

export type Pagination = {
  page: number;
  pageSize: number;
  total: number;
};

export type ApiError = {
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; issue: string }>;
  };
};

export type Owner = {
  id: 1;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
};

export type AuthSession = {
  owner: Owner;
  sessionExpiresAt: string;
};

export type LogoMetadata = {
  contentType: "image/png" | "image/jpeg";
  sizeBytes: number;
  uploadedAt: string;
};

export type StudioSettings = {
  studioName: string;
  studioAddress: string | null;
  studioPhone: string | null;
  studioEmail: string | null;
  vatNumber: string | null;
  logo: LogoMetadata | null;
  paymentInstructions: string | null;
  senderName: string | null;
  senderEmail: string | null;
  replyToEmail: string | null;
  timezone: "Asia/Beirut";
  updatedAt: string;
};

export type Client = {
  id: string;
  contactName: string;
  companyName: string | null;
  email: string;
  phone: string | null;
  billingAddress: string | null;
  defaultPaymentTermsDays: number;
  isArchived: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type InvoiceLineItem = {
  id: string;
  lineNumber: number;
  description: string;
  quantity: string;
  unitPrice: Money;
  lineTotal: Money;
  createdAt: string;
};

export type InvoiceSnapshot = {
  studioName: string;
  studioAddress: string | null;
  studioPhone: string | null;
  studioEmail: string | null;
  studioVatNumber: string | null;
  logoAvailable: boolean;
  paymentInstructions: string | null;
  clientContactName: string;
  clientCompanyName: string | null;
  clientEmail: string;
  clientPhone: string | null;
  clientBillingAddress: string | null;
  snapshotCreatedAt: string;
};

export type Invoice = {
  id: string;
  clientId: string;
  invoiceNumber: string | null;
  lifecycle: "draft" | "sent" | "void";
  paymentState: "unpaid" | "partially_paid" | "paid";
  isOverdue: boolean;
  issueDate: string;
  dueDate: string;
  currencyCode: "USD";
  vatEnabled: boolean;
  vatRate: 0.11;
  subtotal: Money;
  vatAmount: Money;
  total: Money;
  netPaid: Money;
  remainingBalance: Money;
  notes: string | null;
  lineItems: InvoiceLineItem[];
  sentAt: string | null;
  sentToEmail: string | null;
  pdfAvailable: boolean;
  voidedAt: string | null;
  createdAt: string;
  updatedAt: string;
  snapshot: InvoiceSnapshot | null;
};

export type PaymentReversal = {
  id: string;
  paymentId: string;
  reversedAt: string;
  reason: string | null;
};

export type Payment = {
  id: string;
  invoiceId: string;
  amount: Money;
  paymentDate: string;
  method: "bank_transfer" | "cash" | "other";
  note: string | null;
  isReversed: boolean;
  recordedAt: string;
  reversal: PaymentReversal | null;
};

export type ReminderDelivery = {
  id: string;
  invoiceId: string;
  stage: "before_due_3_days" | "due_date" | "after_due_7_days" | "after_due_14_days";
  scheduledFor: string;
  status: "pending" | "processing" | "sent" | "skipped" | "cancelled" | "failed";
  sentAt: string | null;
  skipReason: string | null;
};

export type EmailAttempt = {
  id: string;
  invoiceId: string;
  reminderDeliveryId: string | null;
  purpose: "invoice_initial" | "invoice_resend" | "reminder";
  recipientEmail: string;
  subject: string;
  status: "queued" | "accepted" | "failed";
  attemptedAt: string;
  acceptedAt: string | null;
  providerMessageId: string | null;
  failureCode: string | null;
  failureMessage: string | null;
};

export type OperationalAlert = {
  id: string;
  emailAttemptId: string | null;
  invoiceId: string | null;
  jobRunId: string | null;
  status: "open" | "dismissed" | "resolved";
  message: string;
  createdAt: string;
  dismissedAt: string | null;
  resolvedAt: string | null;
};

export type PdfAccessLink = {
  url: string;
  expiresAt: string;
};

export type InvoiceSendResult = {
  invoice: Invoice;
  emailAttempt: EmailAttempt;
  message?: string;
};

export type ClientInvoiceList = {
  data: Invoice[];
  pagination: Pagination;
  totalUnpaidBalance: Money;
};

export type ScenarioName =
  | "happy"
  | "empty"
  | "single"
  | "large-500"
  | "arabic"
  | "long-strings"
  | "nulls"
  | "orphans"
  | "numeric-minmax"
  | "dates-extremes"
  | "malformed-error";

export type FixtureStore = {
  owner: Owner;
  session: AuthSession | null;
  settings: StudioSettings;
  clients: Client[];
  invoices: Invoice[];
  payments: Payment[];
  reminders: ReminderDelivery[];
  emailAttempts: EmailAttempt[];
  alerts: OperationalAlert[];
};
