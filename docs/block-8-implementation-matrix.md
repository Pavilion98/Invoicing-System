# Block 8 implementation matrix

Source of truth: `docs/Haddad_Studio_API_OpenAPI_1.1.yaml` plus accepted frontend-planning amendments.

Actual OpenAPI operation count: **51**.

A route file existing is not treated as completion by itself. Status below reflects implemented validation, authorization, business logic, persistence, and tests as of this branch.

Pending findings that remain unresolved: #1, #4, #7, #8, #9.

Rejected findings that were not revived: #3, #10, #12.

| Method | Path | operationId | Auth | Status | Tests | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/auth/login` | loginOwner | Public | Implemented | `auth.integration.test.ts` | Generic 401, hashed session cookie, DB rate limit |
| POST | `/auth/logout` | logoutOwner | Session | Implemented | `auth.integration.test.ts` | Revokes session and clears cookie |
| GET | `/auth/me` | getCurrentOwner | Session | Implemented | `auth.integration.test.ts` | Inactive/expired sessions rejected |
| POST | `/auth/password-reset-requests` | requestPasswordReset | Public | Implemented | `auth.integration.test.ts` | Generic 202; SMTP required for actual delivery |
| POST | `/auth/password-reset` | completePasswordReset | Public | Implemented | `auth.integration.test.ts` | Single-use token, session revocation |
| GET | `/settings/studio` | getStudioSettings | Session | Implemented | `settings.integration.test.ts` | |
| PATCH | `/settings/studio` | updateStudioSettings | Session | Implemented | `settings.integration.test.ts` | |
| PUT | `/settings/studio/logo` | uploadStudioLogo | Session | Implemented | `settings.integration.test.ts` | PNG/JPEG, 2 MB, private storage |
| GET | `/clients` | listClients | Session | Implemented | `clients.integration.test.ts` | Pagination, search, includeArchived |
| POST | `/clients` | createClient | Session | Implemented | `clients.integration.test.ts` | Finding #11 idempotency |
| GET | `/clients/{clientId}` | getClient | Session | Implemented | `clients.integration.test.ts` | |
| PATCH | `/clients/{clientId}` | updateClient | Session | Implemented | `clients.integration.test.ts` | |
| POST | `/clients/{clientId}/archive` | archiveClient | Session | Implemented | Route + service | No restore endpoint in contract |
| GET | `/clients/{clientId}/invoices` | listClientInvoices | Session | Implemented | Route + service | Includes `totalUnpaidBalance` |
| GET | `/invoices` | listInvoices | Session | Implemented | `invoices.integration.test.ts` | Calculated payment/overdue filters |
| POST | `/invoices` | createInvoiceDraft | Session | Implemented | `invoices.integration.test.ts` | Finding #5 idempotency |
| GET | `/invoices/{invoiceId}` | getInvoice | Session | Implemented | `invoices.integration.test.ts` | |
| PATCH | `/invoices/{invoiceId}` | updateInvoiceDraft | Session | Implemented | `invoices.integration.test.ts` | Draft only |
| POST | `/invoices/{invoiceId}/send` | sendInvoice | Session | Implemented | `invoices.integration.test.ts` | Number, snapshot, PDF before email |
| POST | `/invoices/{invoiceId}/resend` | resendInvoice | Session | Implemented | `invoices.integration.test.ts` | Finding #6; stored PDF reused |
| POST | `/invoices/{invoiceId}/void` | voidInvoice | Session | Implemented | `invoices.integration.test.ts` | Requires reversed payments |
| POST | `/invoices/{invoiceId}/pdf-access-link` | createInvoicePdfAccessLink | Session | Implemented | `invoices.integration.test.ts` | Hashed 10-minute token |
| GET | `/invoices/{invoiceId}/pdf` | downloadInvoicePdf | Public token | Implemented | `invoices.integration.test.ts` | Single-use, no-store, no session |
| POST | `/invoices/{invoiceId}/line-items` | addInvoiceLineItem | Session | Implemented | Service + route | Draft only |
| PATCH | `/invoices/{invoiceId}/line-items/{lineItemId}` | updateInvoiceLineItem | Session | Implemented | Service + route | Draft only |
| DELETE | `/invoices/{invoiceId}/line-items/{lineItemId}` | deleteInvoiceLineItem | Session | Implemented | Service + route | Last line rejected |
| GET | `/invoices/{invoiceId}/payments` | listInvoicePayments | Session | Implemented | `invoices.integration.test.ts` | |
| POST | `/invoices/{invoiceId}/payments` | recordInvoicePayment | Session | Implemented | `invoices.integration.test.ts` | Invoice row lock, overpayment 422 |
| POST | `/payments/{paymentId}/reverse` | reversePayment | Session | Implemented | `invoices.integration.test.ts` | Duplicate reversal 409 |
| GET | `/invoices/{invoiceId}/reminders` | listInvoiceReminders | Session | Implemented | Route + service | 09:00 Asia/Beirut stages |
| GET | `/invoices/{invoiceId}/email-attempts` | listInvoiceEmailAttempts | Session | Implemented | Route + service | |
| GET | `/operational-alerts` | listOperationalAlerts | Session | Implemented | `block8-coverage.integration.test.ts` | `invoiceId` derived from EmailAttempt |
| GET | `/operational-alerts/{alertId}` | getOperationalAlert | Session | Implemented | Route + service | |
| POST | `/operational-alerts/{alertId}/dismiss` | dismissOperationalAlert | Session | Implemented | Route + service | |
| GET | `/dashboard/summary` | getDashboardSummary | Session | Implemented | `block8-coverage.integration.test.ts` | Beirut month collections |
| GET | `/dashboard/overdue-invoices` | getOverdueInvoices | Session | Implemented | Route + service | |
| GET | `/dashboard/upcoming-retainers` | getUpcomingRetainers | Session | Implemented | Route + service | |
| GET | `/invoices/{invoiceId}/events` | listInvoiceEvents | Session | Implemented | Route + service | |
| GET | `/clients/{clientId}/reminder-settings` | getClientReminderSettings | Session | Implemented | `block8-coverage.integration.test.ts` | |
| PATCH | `/clients/{clientId}/reminder-settings` | updateClientReminderSettings | Session | Implemented | Route + service | Finding #4 remains pending |
| POST | `/clients/{clientId}/reminder-pauses` | openClientReminderPause | Session | Implemented | Route + service | Finding #4 remains pending |
| POST | `/clients/{clientId}/reminder-pauses/{pauseId}/resume` | resumeClientReminderPause | Session | Implemented | Route + service | Finding #4 remains pending |
| GET | `/reminder-templates` | listReminderTemplates | Session | Implemented | `block8-coverage.integration.test.ts` | |
| PATCH | `/reminder-templates/{stage}` | updateReminderTemplate | Session | Implemented | Route + service | |
| GET | `/retainers` | listRetainers | Session | Implemented | `block8-coverage.integration.test.ts` | |
| POST | `/retainers` | createRetainer | Session | Implemented | Route + service | No extra clients endpoint |
| GET | `/retainers/{retainerId}` | getRetainer | Session | Implemented | Route + service | |
| PATCH | `/retainers/{retainerId}` | updateRetainer | Session | Implemented | Route + service | |
| POST | `/retainers/{retainerId}/pause` | pauseRetainer | Session | Implemented | Route + service | |
| POST | `/retainers/{retainerId}/resume` | resumeRetainer | Session | Implemented | Route + service | |
| GET | `/retainers/{retainerId}/billings` | listRetainerBillings | Session | Implemented | Route + service | Invoice generation blocked by Finding #9 |

## Remaining acceptance gaps

- Finding #1: first-owner production provisioning is not defined. Development uses the existing seeded owner. No public registration was added.
- Finding #4: both contract pause workflows are implemented, but the canonical product workflow is still pending.
- Finding #7: reminder dispatch does not invent weekend suppression.
- Finding #8: quantity accepts the contract's six-decimal pattern; any stricter precision rule is still pending.
- Finding #9: retainer billing records can be listed, but generating invoices from retainers is blocked until VAT-copy behavior is confirmed.
- Email delivery requires SMTP configuration. Unconfigured sends fail and create alerts; they are not reported as accepted.
- Production owner login requires a real password hash. The seed placeholder is not a usable production credential.
