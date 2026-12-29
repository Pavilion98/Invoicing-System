import { FIXTURE_ERRORS } from "@/prototype/adapter/errors";
import {
  delay,
  getAdapterState,
  paginate,
  setSimulatedSession,
} from "@/prototype/adapter/store";
import { IDS } from "@/prototype/fixtures/ids";
import type {
  ApiError,
  AuthSession,
  Client,
  EmailAttempt,
  Invoice,
  OperationalAlert,
  Payment,
  ReminderDelivery,
  StudioSettings,
} from "@/prototype/types";

export type AdapterResult<T> = { ok: true; data: T } | { ok: false; status: number; error: ApiError };

async function simulateLatency(kind: "normal" | "slow" = "normal"): Promise<void> {
  await delay(kind === "slow" ? 1200 : 40);
}

function fail(status: number, error: ApiError): AdapterResult<never> {
  return { ok: false, status, error };
}

export async function fixtureGetMe(options?: { slow?: boolean }): Promise<AdapterResult<AuthSession>> {
  await simulateLatency(options?.slow ? "slow" : "normal");
  const state = getAdapterState();
  if (state.offline) return fail(0, FIXTURE_ERRORS.server);
  if (state.session !== "signed-in" || !state.store.session) {
    return fail(401, FIXTURE_ERRORS.unauthorized);
  }
  return { ok: true, data: state.store.session };
}

export async function fixtureLogin(
  email: string,
  password: string,
): Promise<AdapterResult<AuthSession>> {
  await simulateLatency();
  if (!email || !password) return fail(422, FIXTURE_ERRORS.validation);
  if (email !== "owner@haddad-studio.example" || password !== "prototype-password") {
    return fail(401, FIXTURE_ERRORS.invalidCredentials);
  }
  setSimulatedSession("signed-in");
  const session = getAdapterState().store.session;
  if (!session) return fail(500, FIXTURE_ERRORS.server);
  return { ok: true, data: session };
}

export async function fixtureLogout(): Promise<AdapterResult<null>> {
  await simulateLatency();
  setSimulatedSession("signed-out");
  return { ok: true, data: null };
}

export async function fixtureListClients(query: {
  page?: number;
  pageSize?: number;
  search?: string;
  includeArchived?: boolean;
}): Promise<AdapterResult<{ data: Client[]; pagination: { page: number; pageSize: number; total: number } }>> {
  await simulateLatency();
  const state = getAdapterState();
  if (state.offline) return fail(0, FIXTURE_ERRORS.server);
  if (state.session !== "signed-in") return fail(401, FIXTURE_ERRORS.unauthorized);
  let rows = state.store.clients;
  if (!query.includeArchived) rows = rows.filter((client) => !client.isArchived);
  if (query.search) {
    const needle = query.search.toLowerCase();
    rows = rows.filter(
      (client) =>
        client.contactName.toLowerCase().includes(needle) ||
        (client.companyName ?? "").toLowerCase().includes(needle) ||
        client.email.toLowerCase().includes(needle),
    );
  }
  return { ok: true, data: paginate(rows, query.page ?? 1, query.pageSize ?? 20) };
}

export async function fixtureGetClient(clientId: string): Promise<AdapterResult<Client>> {
  await simulateLatency();
  const client = getAdapterState().store.clients.find((item) => item.id === clientId);
  if (!client) return fail(404, FIXTURE_ERRORS.notFound);
  return { ok: true, data: client };
}

export async function fixtureListInvoices(query: {
  page?: number;
  pageSize?: number;
  clientId?: string;
  lifecycle?: string;
  paymentState?: string;
  overdue?: boolean;
}): Promise<AdapterResult<{ data: Invoice[]; pagination: { page: number; pageSize: number; total: number } }>> {
  await simulateLatency();
  let rows = getAdapterState().store.invoices;
  if (query.clientId) rows = rows.filter((invoice) => invoice.clientId === query.clientId);
  if (query.lifecycle) rows = rows.filter((invoice) => invoice.lifecycle === query.lifecycle);
  if (query.paymentState) rows = rows.filter((invoice) => invoice.paymentState === query.paymentState);
  if (query.overdue) rows = rows.filter((invoice) => invoice.isOverdue);
  return { ok: true, data: paginate(rows, query.page ?? 1, query.pageSize ?? 20) };
}

export async function fixtureGetInvoice(invoiceId: string): Promise<AdapterResult<Invoice>> {
  await simulateLatency();
  const invoice = getAdapterState().store.invoices.find((item) => item.id === invoiceId);
  if (!invoice) return fail(404, FIXTURE_ERRORS.notFound);
  return { ok: true, data: invoice };
}

export async function fixtureListPayments(invoiceId: string): Promise<AdapterResult<Payment[]>> {
  await simulateLatency();
  return {
    ok: true,
    data: getAdapterState().store.payments.filter((payment) => payment.invoiceId === invoiceId),
  };
}

export async function fixtureListReminders(invoiceId: string): Promise<AdapterResult<ReminderDelivery[]>> {
  await simulateLatency();
  return {
    ok: true,
    data: getAdapterState().store.reminders.filter((item) => item.invoiceId === invoiceId),
  };
}

export async function fixtureListEmailAttempts(invoiceId: string): Promise<AdapterResult<EmailAttempt[]>> {
  await simulateLatency();
  return {
    ok: true,
    data: getAdapterState().store.emailAttempts.filter((item) => item.invoiceId === invoiceId),
  };
}

export async function fixtureListAlerts(query: {
  status?: string;
  page?: number;
  pageSize?: number;
}): Promise<AdapterResult<{ data: OperationalAlert[]; pagination: { page: number; pageSize: number; total: number } }>> {
  await simulateLatency();
  let rows = getAdapterState().store.alerts;
  if (query.status) rows = rows.filter((alert) => alert.status === query.status);
  return { ok: true, data: paginate(rows, query.page ?? 1, query.pageSize ?? 20) };
}

export async function fixtureGetAlert(alertId: string): Promise<AdapterResult<OperationalAlert>> {
  await simulateLatency();
  const alert = getAdapterState().store.alerts.find((item) => item.id === alertId);
  if (!alert) return fail(404, FIXTURE_ERRORS.notFound);
  return { ok: true, data: alert };
}

export async function fixtureGetSettings(): Promise<AdapterResult<StudioSettings>> {
  await simulateLatency();
  return { ok: true, data: getAdapterState().store.settings };
}

export function fixturePdfPlaceholder(invoiceId: string): string {
  return `Fixture PDF placeholder for invoice ${invoiceId}. No stored PDF bytes are loaded.`;
}

export const FIXTURE_IDS = IDS;
