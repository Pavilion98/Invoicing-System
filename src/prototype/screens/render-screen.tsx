"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  Banner,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PaginationBar,
  Skeleton,
} from "@/prototype/components/ui";
import { fourXxMessage, IDS, storeFor } from "@/prototype/screens/helpers";
import type { ScreenViewProps } from "@/prototype/screens/context";

function Shell({
  title,
  children,
  privateNav = true,
}: {
  title: string;
  children: ReactNode;
  privateNav?: boolean;
}) {
  return (
    <div className="prototype-shell">
      <nav className="prototype-nav">
        <strong>Haddad Studio</strong>
        {privateNav ? (
          <>
            <Link href="/prototype/app">Home</Link>
            <Link href="/prototype/app/clients">Clients</Link>
            <Link href="/prototype/app/invoices">Invoices</Link>
            <Link href="/prototype/app/settings/studio">Studio settings</Link>
            <Link href="/prototype/app/operational-alerts">Alerts</Link>
            <Link href="/prototype/gallery/06-sign-out/success">Sign out</Link>
          </>
        ) : (
          <>
            <Link href="/prototype/gallery/02-sign-in/success">Sign in</Link>
            <Link href="/prototype/gallery/04-forgot-password/success">Forgot password</Link>
          </>
        )}
      </nav>
      <div className="prototype-main">
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function RenderScreen(props: ScreenViewProps) {
  const store = useMemo(() => storeFor(props.scenario), [props.scenario]);
  const state = props.entry.stateSlug;
  const screen = props.entry.screenNumber;
  const [dialog, setDialog] = useState<string | null>(null);
  const [email, setEmail] = useState("owner@haddad-studio.example");
  const [password, setPassword] = useState("");

  if (screen === 33) {
    return (
      <Shell title="Not found" privateNav={false}>
        <Banner tone="info">That page or resource could not be found.</Banner>
        <Link href="/prototype/app">Return home</Link>
      </Shell>
    );
  }
  if (screen === 34) {
    return (
      <Shell title="Unauthorized" privateNav={false}>
        <Banner tone="warn">You do not have access to this page.</Banner>
        <Link href="/prototype/gallery/02-sign-in/success">Go to sign in</Link>
      </Shell>
    );
  }
  if (screen === 35) {
    return (
      <Shell title="Something went wrong" privateNav={false}>
        <Banner tone="error">Something went wrong. No internal details are shown.</Banner>
        <button className="prototype-btn" type="button">
          Retry
        </button>
      </Shell>
    );
  }

  if (screen === 3) {
    return (
      <Shell title="Sign up unavailable" privateNav={false}>
        {state === "offline" ? <Banner tone="warn">You appear to be offline. This static notice can still render if already loaded.</Banner> : null}
        <p>Self-service registration is unavailable for this single-owner product.</p>
        <Link href="/prototype/gallery/02-sign-in/success">Go to Sign in</Link>
      </Shell>
    );
  }

  if (screen === 2) {
    return (
      <Shell title="Sign in" privateNav={false}>
        {state === "offline" ? <Banner tone="warn">You are offline. Credentials cannot be submitted.</Banner> : null}
        {state === "error-network" ? <ErrorState title="Could not reach the sign-in service. Your email was kept. This is not an invalid-credentials result." /> : null}
        {state === "error-5xx" ? <ErrorState title="Sign-in failed because of a server error. Your email was kept." /> : null}
        {state === "error-4xx" ? <ErrorState title={fourXxMessage(props.code, "Sign in")} /> : null}
        {state === "success" ? <Banner tone="ok">Signed in with a simulated local session. Redirecting to the validated next path or home.</Banner> : null}
        {state === "unsaved" ? <Banner tone="info">Email is kept while the form is active. Password is cleared after a 401. Leaving discards both fields.</Banner> : null}
        {state === "slow" ? <Banner tone="info">Signing in… submit is disabled.</Banner> : null}
        <div className="prototype-card">
          <label className="prototype-field">
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="prototype-field">
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button className="prototype-btn" type="button" disabled={state === "slow" || state === "offline"}>
            {state === "slow" ? "Signing in…" : "Sign in"}
          </button>
        </div>
      </Shell>
    );
  }

  if (screen === 1) {
    if (state === "loading-initial" || state === "slow") {
      return (
        <Shell title="Restoring session" privateNav={false}>
          <Skeleton rows={6} />
          <p>Checking the owner session. Private data stays hidden.</p>
        </Shell>
      );
    }
    if (state === "error-network" || (state === "error-4xx" && props.code === "401") || state === "error-5xx") {
      return (
        <Shell title="Session restoration" privateNav={false}>
          <ErrorState title={state === "error-4xx" ? fourXxMessage("401", "App entry") : "Could not restore the session. Retry without showing cached private data."} />
        </Shell>
      );
    }
    return (
      <Shell title="App entry">
        {state === "offline" ? <Banner tone="warn">You are offline. Private data is not cached.</Banner> : null}
        {state === "loading-refetch" ? <Banner tone="info">Refreshing operational alerts…</Banner> : null}
        {state === "partial" || (state === "error-4xx" && props.code === "400") ? (
          <ErrorState title="The alert panel could not be loaded. The rest of the app remains usable." />
        ) : null}
        {state === "empty-never" ? <EmptyState title="No operational alerts" /> : null}
        {state === "success" || state === "loading-refetch" ? (
          <div className="prototype-card">
            <h3>Operational alerts</h3>
            <ul>
              {store.alerts.filter((alert) => alert.status === "open").map((alert) => (
                <li key={alert.id}>{alert.message}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </Shell>
    );
  }

  if (screen === 7) {
    const rows = store.clients.filter((client) => !client.isArchived);
    return (
      <Shell title="Clients">
        {state === "offline" ? <Banner tone="warn">You are offline. Client records are not shown as current.</Banner> : null}
        {state === "loading-initial" || state === "slow" ? <Skeleton rows={8} /> : null}
        {state === "loading-refetch" ? <Banner tone="info">Refreshing clients… previous rows stay visible.</Banner> : null}
        {state === "empty-never" ? <EmptyState title="No clients yet" action={<Link href="/prototype/app/clients/new">Create client</Link>} /> : null}
        {state === "empty-filtered" ? <EmptyState title="No clients match these filters" action={<button className="prototype-btn secondary" type="button">Clear search/filters</button>} /> : null}
        {state === "error-network" || state === "error-5xx" ? <ErrorState title="Could not load clients" /> : null}
        {state === "error-4xx" ? <ErrorState title={fourXxMessage(props.code, "Clients list")} /> : null}
        {state === "success" || state === "loading-refetch" ? (
          <div className="prototype-card">
            <table className="prototype-table">
              <thead>
                <tr><th>Contact</th><th>Company</th><th>Email</th><th>Status</th></tr>
              </thead>
              <tbody>
                {rows.map((client) => (
                  <tr key={client.id}>
                    <td>{client.contactName}</td>
                    <td>{client.companyName ?? "—"}</td>
                    <td>{client.email}</td>
                    <td>{client.isArchived ? "Archived" : "Active"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar page={1} pageSize={20} total={rows.length} />
          </div>
        ) : null}
      </Shell>
    );
  }

  if (screen === 12) {
    const activeClients = store.clients.filter((client) => !client.isArchived);
    return (
      <Shell title="Create invoice draft">
        {state === "offline" ? <Banner tone="warn">You are offline. Invoice creation is not queued.</Banner> : null}
        {state === "loading-initial" ? <Skeleton /> : null}
        {state === "loading-refetch" ? <Banner tone="info">Refreshing the client selector. Entered invoice fields stay visible.</Banner> : null}
        {state === "empty-never" ? <EmptyState title={activeClients.length === 0 ? "No active clients yet" : "Add your first line item"} /> : null}
        {state === "empty-filtered" ? <EmptyState title="No active clients match" /> : null}
        {state === "error-network" ? <ErrorState title="The client selector failed, or draft creation timed out. The form was preserved." /> : null}
        {state === "error-4xx" ? <ErrorState title={fourXxMessage(props.code, "Create invoice")} /> : null}
        {state === "error-5xx" ? <ErrorState title="Draft creation result is unknown. Check the invoice list before retrying." /> : null}
        {state === "partial" ? <Banner tone="warn">Clients loaded, but draft creation failed. The form was kept.</Banner> : null}
        {state === "stale" ? <Banner tone="warn">The selected client is archived or missing. Choose another active client.</Banner> : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard draft?" body="This draft exists only in the form. Leaving will discard it." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        {state === "slow" ? <Banner tone="info">Creating draft… Create stays disabled.</Banner> : null}
        {state === "success" ? <Banner tone="ok">Draft created. Invoice number stays empty until Send.</Banner> : null}
        {state !== "loading-initial" && state !== "empty-never" && state !== "empty-filtered" ? (
          <div className="prototype-card">
            <label className="prototype-field">Client
              <select defaultValue={activeClients[0]?.id}>
                {activeClients.map((client) => <option key={client.id} value={client.id}>{client.contactName}</option>)}
              </select>
            </label>
            <p>Line items and server-calculated totals appear after a successful create.</p>
            <button className="prototype-btn" type="button" disabled={state === "slow"}>Create draft</button>
          </div>
        ) : null}
      </Shell>
    );
  }

  if (screen === 13) {
    const invoice = store.invoices.find((item) => item.id === IDS.invoiceSent) ?? store.invoices[0];
    return (
      <Shell title="Invoice detail">
        {state === "offline" ? <Banner tone="warn">Invoice state may be stale. Send, void, and payments are blocked.</Banner> : null}
        {state === "loading-initial" || state === "slow" ? <Skeleton rows={8} /> : null}
        {state === "loading-refetch" ? <Banner tone="info">Refreshing invoice after the last action…</Banner> : null}
        {state === "error-network" || state === "error-5xx" ? <ErrorState title="Could not load the invoice" /> : null}
        {state === "error-4xx" ? <ErrorState title={fourXxMessage(props.code, "Invoice detail")} /> : null}
        {state === "partial" ? <Banner tone="warn">Invoice loaded. Payments, reminders, or email attempts failed in one panel.</Banner> : null}
        {state === "stale" ? <Banner tone="warn">A conflict occurred. The persisted lifecycle was reloaded.</Banner> : null}
        {invoice && !["loading-initial", "error-network", "error-5xx", "error-4xx"].includes(state) ? (
          <div className="prototype-card">
            <p>{invoice.invoiceNumber ?? "Draft"} · {invoice.lifecycle} · {invoice.paymentState}</p>
            <p>Total {invoice.total} · Balance {invoice.remainingBalance} · Overdue: {invoice.isOverdue ? "yes" : "no"}</p>
            <p>{invoice.snapshot ? `${invoice.snapshot.clientContactName} / ${invoice.snapshot.clientCompanyName ?? ""}` : "No snapshot on draft"}</p>
            <div className="prototype-actions">
              <Link href="/prototype/gallery/16-send/destructive">Send</Link>
              <Link href="/prototype/gallery/19-payments/success">Payments</Link>
              <Link href="/prototype/gallery/21-activity/success">Activity</Link>
            </div>
          </div>
        ) : null}
      </Shell>
    );
  }

  if (screen === 15) {
    return (
      <Shell title="Invoice line-item editor">
        <p>Parent draft remains visible behind this contextual editor.</p>
        {state === "offline" ? <Banner tone="warn">Line changes are not queued offline.</Banner> : null}
        {state === "error-network" || state === "error-5xx" ? <ErrorState title="Could not save the line. Description, quantity, and unit price were kept." /> : null}
        {state === "error-4xx" ? <ErrorState title={fourXxMessage(props.code, "Line-item editor")} /> : null}
        {state === "stale" ? <Banner tone="warn">This invoice is no longer a draft. Line edits are closed.</Banner> : null}
        {state === "success" ? <Banner tone="ok">Line saved. Parent totals were updated from the fixture response.</Banner> : null}
        {state === "slow" ? <Banner tone="info">Saving line…</Banner> : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard line edits?" body="Description, quantity, or unit price changed." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        {state === "destructive" ? <ConfirmDialog title="Remove line?" body="The last remaining line cannot be deleted. Removal is available only on a draft." confirmLabel="Remove line" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        <div className="prototype-dialog">
          <label className="prototype-field">Description<input defaultValue="Brand identity workshop" /></label>
          <label className="prototype-field">Quantity<input defaultValue="2.000000" /></label>
          <label className="prototype-field">Unit price<input defaultValue="100.00" /></label>
        </div>
      </Shell>
    );
  }

  if (screen === 16) {
    return (
      <Shell title="Send invoice confirmation">
        {state === "offline" ? <Banner tone="warn">Issuance is blocked until the fixture service is reachable.</Banner> : null}
        {state === "loading-refetch" || state === "slow" ? <Banner tone="info">Sending… confirmation stays disabled.</Banner> : null}
        {state === "error-network" || state === "error-5xx" ? <ErrorState title="Send result is unknown. Reconcile the invoice and email attempts before any retry." /> : null}
        {state === "error-4xx" ? <ErrorState title={fourXxMessage(props.code, "Send invoice")} /> : null}
        {state === "partial" ? <Banner tone="warn">Invoice INV-2026-0001 is sent and immutable. The initial email attempt failed. Resend is available.</Banner> : null}
        {state === "success" ? <Banner tone="ok">Issued INV-2026-0001. Email attempt status: accepted.</Banner> : null}
        {state === "stale" ? <Banner tone="warn">This invoice is already issued. Send will not run again.</Banner> : null}
        {state === "destructive" ? <ConfirmDialog title="Issue this invoice?" body="This allocates the invoice number, freezes the PDF, and records the email result. This cannot be undone." confirmLabel="Send invoice" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
      </Shell>
    );
  }

  if (screen === 4) {
    return (
      <Shell title="Forgot password" privateNav={false}>
        {state === "error" ? <ErrorState title="Enter a valid email, wait if rate-limited, or retry after a network error. Account existence is never revealed." /> : null}
        {state === "success" ? <Banner tone="ok">If that email can receive a reset link, instructions were sent.</Banner> : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard email?" body="You entered an email and are leaving this page." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        <label className="prototype-field">Email<input defaultValue="owner@haddad-studio.example" /></label>
      </Shell>
    );
  }

  if (screen === 5) {
    return (
      <Shell title="Reset password" privateNav={false}>
        {state === "error" ? <ErrorState title="The token is invalid, expired, or already used, or the password fields failed validation. Token validity is known only after submit." /> : null}
        {state === "success" ? <Banner tone="ok">Password updated. Existing sessions were revoked. Continue to Sign in.</Banner> : null}
        {state === "unsaved" ? <Banner tone="info">Password fields are cleared after a failed submit or navigation. The token is not stored.</Banner> : null}
        <label className="prototype-field">New password<input type="password" /></label>
      </Shell>
    );
  }

  if (screen === 6) {
    return (
      <Shell title="Sign out">
        {state === "loading" ? <Banner tone="info">Signing out…</Banner> : null}
        {state === "error" ? <Banner tone="warn">Server revocation could not be confirmed. Local private state was cleared.</Banner> : null}
        {state === "success" ? <Banner tone="ok">Signed out. Private screens are no longer available.</Banner> : null}
      </Shell>
    );
  }

  if (screen === 8) {
    return (
      <Shell title="Create client">
        {state === "error" ? <ErrorState title="Client create failed. All fields were preserved. Check the client list before retrying an ambiguous timeout." /> : null}
        {state === "success" ? <Banner tone="ok">Client created. Continue to client detail.</Banner> : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard client?" body="This form has unsaved client details." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        <label className="prototype-field">Contact name<input defaultValue="ليلى حداد" /></label>
        <label className="prototype-field">Email<input defaultValue="layla@cedar.example" /></label>
      </Shell>
    );
  }

  if (screen === 9) {
    const client = store.clients[0];
    return (
      <Shell title="Client detail / edit">
        {state === "loading" ? <Skeleton /> : null}
        {state === "error" ? <ErrorState title="Could not load or save this client." /> : null}
        {state === "success" && client ? (
          <div className="prototype-card">
            <p>{client.contactName}</p>
            <p>{client.companyName ?? "No company"}</p>
            <p>{client.email}</p>
            <p>Terms: {client.defaultPaymentTermsDays} days</p>
          </div>
        ) : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard client edits?" body="Contact, billing, or payment-term fields changed." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        {state === "destructive" ? <ConfirmDialog title="Archive client?" body={`${client?.contactName ?? "This client"} will be excluded from active selectors. Financial records remain.`} confirmLabel="Archive" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
      </Shell>
    );
  }

  if (screen === 10) {
    const rows = store.invoices.filter((invoice) => invoice.clientId === IDS.clientActive);
    return (
      <Shell title="Client invoices and balance">
        {state === "loading" ? <Skeleton /> : null}
        {state === "empty" ? <EmptyState title="No invoices for this client yet" /> : null}
        {state === "error" ? <ErrorState title="Could not load this client's invoices." /> : null}
        {state === "success" ? (
          <div className="prototype-card">
            <p>Total unpaid balance: 710.00</p>
            <ul>{rows.map((invoice) => <li key={invoice.id}>{invoice.invoiceNumber ?? "Draft"} · {invoice.remainingBalance}</li>)}</ul>
          </div>
        ) : null}
      </Shell>
    );
  }

  if (screen === 11) {
    return (
      <Shell title="Invoices">
        {state === "loading" ? <Skeleton /> : null}
        {state === "empty" && props.emptyVariant === "never" ? <EmptyState title="No invoices yet" /> : null}
        {state === "empty" && props.emptyVariant === "filtered" ? <EmptyState title="No invoices match these filters" /> : null}
        {state === "error" ? <ErrorState title="Could not load invoices. Filter state was kept." /> : null}
        {state === "success" ? (
          <div className="prototype-card">
            <table className="prototype-table">
              <thead><tr><th>Number</th><th>Lifecycle</th><th>Payment</th><th>Total</th></tr></thead>
              <tbody>
                {store.invoices.slice(0, 20).map((invoice) => (
                  <tr key={invoice.id}>
                    <td>{invoice.invoiceNumber ?? "Draft"}</td>
                    <td>{invoice.lifecycle}</td>
                    <td>{invoice.paymentState}{invoice.isOverdue ? " · overdue" : ""}</td>
                    <td>{invoice.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PaginationBar page={1} pageSize={20} total={store.invoices.length} />
          </div>
        ) : null}
      </Shell>
    );
  }

  if (screen === 14) {
    return (
      <Shell title="Edit draft invoice">
        {state === "loading" ? <Skeleton /> : null}
        {state === "error" ? <ErrorState title="Could not load or save this draft." /> : null}
        {state === "success" ? <Banner tone="ok">Draft saved. Server-calculated amounts are shown.</Banner> : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard draft edits?" body="Header fields or line items changed since the last save." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        <label className="prototype-field">Issue date<input defaultValue="2026-12-10" /></label>
      </Shell>
    );
  }

  if (screen === 17) {
    return (
      <Shell title="Resend invoice">
        {state === "error" ? <ErrorState title="Resend failed. Inspect email attempts before retrying." /> : null}
        {state === "success" ? <Banner tone="ok">A new email attempt was recorded. The stored PDF and snapshot are unchanged.</Banner> : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard replacement email?" body="A replacement recipient was entered." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        <label className="prototype-field">Recipient<input defaultValue="layla@cedar.example" /></label>
      </Shell>
    );
  }

  if (screen === 18) {
    return (
      <Shell title="Void invoice confirmation">
        {state === "error" ? <ErrorState title="Void failed. Reload the invoice and payments before retrying." /> : null}
        {state === "success" ? <Banner tone="ok">Invoice is void. Number, PDF, and history are preserved.</Banner> : null}
        {state === "destructive" ? <ConfirmDialog title="Void this invoice?" body="The invoice is permanently voided. Every payment must already be reversed." confirmLabel="Void invoice" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
      </Shell>
    );
  }

  if (screen === 19) {
    const payments = store.payments.filter((payment) => payment.invoiceId === IDS.invoicePartial);
    return (
      <Shell title="Invoice payments">
        {state === "loading" ? <Skeleton /> : null}
        {state === "empty" ? <EmptyState title="No payments recorded" /> : null}
        {state === "error" ? <ErrorState title="Could not load or record payments." /> : null}
        {state === "success" ? (
          <div className="prototype-card">
            <ul>{payments.map((payment) => <li key={payment.id}>{payment.amount} · {payment.method} · {payment.isReversed ? "reversed" : "recorded"}</li>)}</ul>
          </div>
        ) : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard payment?" body="Amount, date, method, or note was entered." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
      </Shell>
    );
  }

  if (screen === 20) {
    return (
      <Shell title="Reverse payment confirmation">
        {state === "error" ? <ErrorState title="Reversal failed. Reload the ledger before repeating." /> : null}
        {state === "success" ? <Banner tone="ok">Payment reversed. The original record remains and the balance was updated.</Banner> : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard reversal reason?" body="A reversal reason was entered." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
        {state === "destructive" ? <ConfirmDialog title="Reverse this payment?" body="A full additive reversal is recorded. The original payment is not deleted." confirmLabel="Reverse payment" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
      </Shell>
    );
  }

  if (screen === 21) {
    return (
      <Shell title="Reminder and email activity">
        {state === "loading" ? <Skeleton /> : null}
        {state === "empty" ? (
          <>
            <EmptyState title="No reminder stages recorded yet" />
            <EmptyState title="No email attempts recorded yet" />
          </>
        ) : null}
        {state === "error" ? <ErrorState title="Could not load reminder or email activity." /> : null}
        {state === "success" ? (
          <div className="prototype-card">
            <h3>Reminders</h3>
            <ul>{store.reminders.map((item) => <li key={item.id}>{item.stage} · {item.status}</li>)}</ul>
            <h3>Email attempts</h3>
            <ul>{store.emailAttempts.map((item) => <li key={item.id}>{item.purpose} · {item.status}</li>)}</ul>
          </div>
        ) : null}
      </Shell>
    );
  }

  if (screen === 22) {
    return (
      <Shell title="Invoice PDF access" privateNav={false}>
        {state === "loading" ? <Skeleton /> : null}
        {state === "error" ? <ErrorState title="This document is unavailable. Ask the owner for a fresh link. Tokens are single-use and expire after 10 minutes." /> : null}
        {state === "success" ? (
          <div className="prototype-card">
            <p>Fixture PDF placeholder for INV-2026-0001.</p>
            <p>No real PDF bytes were generated or retrieved.</p>
          </div>
        ) : null}
      </Shell>
    );
  }

  if (screen === 23) {
    return (
      <Shell title="Studio settings">
        {state === "loading" ? <Skeleton /> : null}
        {state === "error" ? <ErrorState title="Could not load or save studio settings. Logo errors include file-too-large and unsupported type." /> : null}
        {state === "success" ? (
          <div className="prototype-card">
            <p>{store.settings.studioName}</p>
            <p>{store.settings.studioAddress ?? "No address"}</p>
            <p>Timezone {store.settings.timezone}</p>
            <p>Logo: {store.settings.logo ? `${store.settings.logo.contentType} · ${store.settings.logo.sizeBytes} bytes` : "none"}</p>
          </div>
        ) : null}
        {state === "unsaved" ? <ConfirmDialog title="Discard settings?" body="Settings fields or the logo selection changed." confirmLabel="Discard" onConfirm={() => undefined} onCancel={() => undefined} /> : null}
      </Shell>
    );
  }

  if (screen === 24) {
    return (
      <Shell title="Operational alerts">
        {state === "loading" ? <Skeleton /> : null}
        {state === "empty" && props.emptyVariant === "never" ? <EmptyState title="No open alerts" /> : null}
        {state === "empty" && props.emptyVariant === "filtered" ? <EmptyState title="No alerts in this status" /> : null}
        {state === "error" ? <ErrorState title="Could not load alerts. Status and page were kept." /> : null}
        {state === "success" ? (
          <ul className="prototype-card">
            {store.alerts.slice(0, 20).map((alert) => (
              <li key={alert.id}>
                {alert.status} · {alert.message}
                {alert.invoiceId ? ` · invoice ${alert.invoiceId}` : " · no invoice association"}
              </li>
            ))}
          </ul>
        ) : null}
      </Shell>
    );
  }

  if (screen === 25) {
    const alert = store.alerts[0];
    return (
      <Shell title="Operational alert detail">
        {state === "loading" ? <Skeleton /> : null}
        {state === "error" ? <ErrorState title="Could not load or dismiss this alert." /> : null}
        {state === "success" && alert ? (
          <div className="prototype-card">
            <p>{alert.message}</p>
            <p>Status: {alert.status}</p>
            <button className="prototype-btn" type="button" onClick={() => setDialog("dismiss")}>Dismiss</button>
            {dialog === "dismiss" ? <Banner tone="ok">Alert dismissed in local fixture state.</Banner> : null}
          </div>
        ) : null}
      </Shell>
    );
  }

  return <Banner tone="error">No renderer is registered for this screen.</Banner>;
}
