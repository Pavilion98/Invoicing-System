# Frontend Planning, Step 2: State Matrix and Routing

| Field                     | Value                                              |
| ------------------------- | -------------------------------------------------- |
| Student                   | Wassim Harakeh                                     |
| Project name              | Haddad Studio - Invoicing & Payment Follow-up Tool |
| Repo link                 | https://github.com/Pavilion98/Invoicing-System     |
| Step 1 file               | `/docs/frontend-planning-step-1.md`                |
| API contract link or path | docs\Haddad_Studio_API_OpenAPI_1.1.yaml            |
| ERD / schema link or path | src\prisma\schema.prisma                           |
| Started on                | 2026-12-15                                         |
| Submitted on              | 2026-12-16                                         |

> **Contract fact:** OpenAPI 1.1.0 describes the single-owner app. Protected owner endpoints return 401 for a missing/invalid session; the API defines no roles and no 403 response. This matrix records the exact endpoint-specific errors, including 422 and 429 where declared. V1.1 screens remain deferred and are not part of the V1 prototype.

---

## Part A: State matrix

### A.1 Primary-flow screens (full matrix)

#### Screen: 1. App entry / session restoration

Endpoints: `GET /auth/me`; `GET /operational-alerts` (the latter loads the V1 home alert panel).

| State                     | Decision (one line)                                                                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading (initial)         | Call `GET /auth/me` in the session-owning layout; do not render the private shell or cached private data until a valid 200 response is confirmed.                                                                                                                    |
| Loading (refetch)         | Keep the shell and navigation visible; refresh the operational-alert panel independently through `GET /operational-alerts`.                                                                                                                                          |
| Empty (never had data)    | If the open-alert response is empty, show 'No operational alerts' and keep the Clients and Invoices actions available.                                                                                                                                               |
| Empty (filtered to zero)  | n/a: the home panel uses the default open-alert query and has no user-controlled filter; filtered emptiness belongs to Screen #24.                                                                                                                                   |
| Error (network)           | Do not show private cached content; show a session-check or alert-panel retry message according to which request failed.                                                                                                                                             |
| Error (4xx), one per code | 400: keep the shell only if `GET /auth/me` succeeded and show a retryable alert-panel error; 401: clear private client state and redirect to `/sign-in?next=/`; 403, 404, 409, 422, 429: n/a because neither endpoint declares them (the API has no role-based 403). |
| Error (5xx)               | If session lookup fails, keep private routes blocked and show retry; if only alerts fail, keep the shell usable and show an inline alert-panel error.                                                                                                                |
| Partial                   | When `/auth/me` succeeds but `GET /operational-alerts` fails, render the authenticated shell with a retryable panel error rather than blocking the app.                                                                                                              |
| Success                   | Render the private V1 home surface with the current operational alerts and navigation to Clients, Invoices, and Studio settings.                                                                                                                                     |
| Permission variant        | n/a: the ERD and API define one owner and no roles; there is no role-specific home or permission variant.                                                                                                                                                            |
| Stale / conflict          | n/a: session restoration and alert retrieval are reads; no editable resource or conflicting write exists on this screen.                                                                                                                                             |
| Unsaved changes           | n/a: the home surface has no form; the selected alert filter is not on this screen.                                                                                                                                                                                  |
| Destructive confirm       | n/a: no destructive action is performed from the home panel; alert dismissal is Screen #25.                                                                                                                                                                          |
| Slow                      | Show an app-shell loading state while `/auth/me` is pending; after session confirmation, keep navigation usable while the alert panel loads.                                                                                                                         |
| Offline                   | Not supported in V1: do not cache private data or queue financial actions; show an offline banner and allow retry after connectivity returns.                                                                                                                        |

#### Screen: 2. Sign in

Endpoints: `POST /auth/login`.

| State                     | Decision (one line)                                                                                                                                                                                                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading (initial)         | n/a: the page is a public credential form and has no initial data request.                                                                                                                                                                                                                                   |
| Loading (refetch)         | n/a: there is no background read; a new request starts only after the owner submits the form.                                                                                                                                                                                                                |
| Empty (never had data)    | n/a: this is a credential form, not a collection.                                                                                                                                                                                                                                                            |
| Empty (filtered to zero)  | n/a: there is no list or filter on the sign-in page.                                                                                                                                                                                                                                                         |
| Error (network)           | Show a form-level retry message, keep the email, and clear the password only after an authentication failure; never claim the credentials are invalid on a network error.                                                                                                                                    |
| Error (4xx), one per code | 400: generic malformed-request message; 401: 'Invalid email or password' for either credential; 422: show safe field validation without revealing account existence; 429: respect `Retry-After` and disable resubmission until allowed; 403, 404, 409: n/a because `POST /auth/login` does not declare them. |
| Error (5xx)               | Show a retryable form-level error, preserve the email, and do not imply the login failed because of credentials.                                                                                                                                                                                             |
| Partial                   | n/a: login is one request and no private shell is shown until it succeeds.                                                                                                                                                                                                                                   |
| Success                   | Accept the HttpOnly session cookie and redirect to a validated `next` path, or `/` when no valid destination was supplied.                                                                                                                                                                                   |
| Permission variant        | n/a: sign-in is public and the product has one owner role only.                                                                                                                                                                                                                                              |
| Stale / conflict          | n/a: login does not edit an existing resource and the contract declares no 409 response.                                                                                                                                                                                                                     |
| Unsaved changes           | Keep the email while the form is active; clear the password after a 401 and discard both fields on explicit navigation away without persisting credentials.                                                                                                                                                  |
| Destructive confirm       | n/a: submitting credentials does not delete or irreversibly change owner data.                                                                                                                                                                                                                               |
| Slow                      | Disable the submit button and show a spinner while the login request is pending; do not send a second request.                                                                                                                                                                                               |
| Offline                   | Not supported in V1: show an offline message and keep the email field value in the current page; no credential request can succeed offline.                                                                                                                                                                  |

#### Screen: 3. Sign up (not available in approved scope)

Endpoints: None. The approved contract has no registration endpoint; this screen is an explanatory page, not a form.

| State                     | Decision (one line)                                                                                                                                           |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading (initial)         | n/a: the page is static and makes no API request.                                                                                                             |
| Loading (refetch)         | n/a: there is no data request to repeat.                                                                                                                      |
| Empty (never had data)    | n/a: the page is explanatory content, not a list or data view.                                                                                                |
| Empty (filtered to zero)  | n/a: there is no list or filter.                                                                                                                              |
| Error (network)           | n/a: rendering the static notice does not depend on an API request.                                                                                           |
| Error (4xx), one per code | n/a: no registration endpoint is called, so there are no declared 4xx responses for this screen; the missing self-service registration is already Finding #1. |
| Error (5xx)               | n/a: no backend request is made by this page.                                                                                                                 |
| Partial                   | n/a: the page has no independently loaded data sections.                                                                                                      |
| Success                   | Show that self-service registration is unavailable for the single-owner product and link to Sign in; do not display a registration form.                      |
| Permission variant        | n/a: the explanatory page is public and contains no owner data.                                                                                               |
| Stale / conflict          | n/a: no resource is created or edited on this page.                                                                                                           |
| Unsaved changes           | n/a: no fields are editable.                                                                                                                                  |
| Destructive confirm       | n/a: no destructive action exists.                                                                                                                            |
| Slow                      | n/a: there is no network request; the static page has no loading dependency.                                                                                  |
| Offline                   | Not supported as an offline application in V1; the static page may render if already loaded, but no PWA/offline guarantee is made.                            |

#### Screen: 7. Clients list

Endpoints: `GET /clients`.

| State                     | Decision (one line)                                                                                                                                                                                                    |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading (initial)         | Render a table/list skeleton while `GET /clients` loads the first page with `includeArchived=false` by default.                                                                                                        |
| Loading (refetch)         | Keep existing rows visible while search, archive toggle, or pagination refetches; indicate loading in the list controls.                                                                                               |
| Empty (never had data)    | When the owner has no clients, show 'No clients yet' with a clear Create client action.                                                                                                                                |
| Empty (filtered to zero)  | When `search` or `includeArchived` produces no rows, show 'No clients match these filters' with Clear search/filters; do not reuse the first-use empty message.                                                        |
| Error (network)           | Show a retryable list-level error and retain the current search, archive toggle, and page in the URL.                                                                                                                  |
| Error (4xx), one per code | 400: explain invalid page/pageSize/query syntax and reset only invalid query values; 401: redirect to sign-in with this list URL in `next`; 403, 404, 409, 422, 429: n/a because `GET /clients` does not declare them. |
| Error (5xx)               | Keep the current URL state and show 'Could not load clients' with Retry; do not show a false empty list.                                                                                                               |
| Partial                   | n/a: one endpoint supplies the rows and pagination metadata; a failed response is an error, not a partial result.                                                                                                      |
| Success                   | Show client contact/company details, active/archive state, and pagination; selecting a client opens its detail or invoice flow.                                                                                        |
| Permission variant        | n/a: every authenticated user is the same owner; no role-based row or action variant exists.                                                                                                                           |
| Stale / conflict          | n/a: this is a read-only list; client updates and archive outcomes are handled on Screen #9.                                                                                                                           |
| Unsaved changes           | n/a: search, archive toggle, and page are URL-backed view state; no form data is edited in the list.                                                                                                                   |
| Destructive confirm       | n/a: archiving is initiated and confirmed from Client detail / edit (Screen #9), not from the list.                                                                                                                    |
| Slow                      | Show row skeletons on first load and an unobtrusive refresh indicator on subsequent searches/pages; keep the prior rows until the response arrives.                                                                    |
| Offline                   | Not supported in V1: do not show stale client records as current or queue client changes; show offline/retry guidance.                                                                                                 |

#### Screen: 12. Create invoice draft

Endpoints: `GET /clients` for the active-client selector; `POST /invoices` to create the draft.

| State                     | Decision (one line)                                                                                                                                                                                                                                                                                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading (initial)         | Load the active-client selector through `GET /clients`; render the invoice form shell and line editor without inventing a default client.                                                                                                                                                                                                                  |
| Loading (refetch)         | Keep entered invoice fields and line items visible while the client selector search/pagination is refreshed.                                                                                                                                                                                                                                               |
| Empty (never had data)    | The new draft begins with no line items; show 'Add your first line item' and keep Create disabled until at least one valid line exists.                                                                                                                                                                                                                    |
| Empty (filtered to zero)  | If the active-client selector search returns no match, show 'No active clients match' with Clear search and Create client actions; do not allow submission without a real active client.                                                                                                                                                                   |
| Error (network)           | If the client list fails, show an inline selector error; if draft creation times out, preserve the form and reconcile before any repeat POST.                                                                                                                                                                                                              |
| Error (4xx), one per code | 400: malformed request/query, show a form-level correction message; 401: route to sign-in with `/invoices/new` as `next`; 404: selected client no longer exists; 409: selected client is archived (`CLIENT_ARCHIVED`); 422: field/business validation, attach details to the relevant field/line; 403 and 429: n/a because neither endpoint declares them. |
| Error (5xx)               | Keep all entered fields and do not assume the draft was or was not created; check `GET /invoices` before retrying because draft creation has no idempotency key (Finding #5).                                                                                                                                                                              |
| Partial                   | If `GET /clients` succeeds but `POST /invoices` fails, keep the selector and all invoice data usable; do not clear the form or claim a draft exists.                                                                                                                                                                                                       |
| Success                   | On 201, store the returned invoice ID and open Invoice detail; show server-calculated subtotal/VAT/total and `invoiceNumber = null` until Send.                                                                                                                                                                                                            |
| Permission variant        | n/a: the route is session-protected for the single owner and has no role-based variants.                                                                                                                                                                                                                                                                   |
| Stale / conflict          | On 409 `CLIENT_ARCHIVED`, keep the form and require another active client; on 404, refresh the selector and require the owner to choose an existing client.                                                                                                                                                                                                |
| Unsaved changes           | Confirm discard before leaving while the draft is still only in the form; no autosave or local persistence is promised by the contract.                                                                                                                                                                                                                    |
| Destructive confirm       | n/a: this screen creates a draft and has no delete or void action.                                                                                                                                                                                                                                                                                         |
| Slow                      | Disable Create while pending; if it times out, reconcile the invoice list before enabling a second POST to avoid duplicate drafts.                                                                                                                                                                                                                         |
| Offline                   | Not supported in V1: do not queue invoice creation or calculate a locally authoritative draft; preserve current form values in-page and show retry guidance.                                                                                                                                                                                               |

#### Screen: 13. Invoice detail

Endpoints: `GET /invoices/{invoiceId}`; `POST /invoices/{invoiceId}/send`; `POST /invoices/{invoiceId}/resend`; `POST /invoices/{invoiceId}/void`; `POST /invoices/{invoiceId}/pdf-access-link`; `GET /invoices/{invoiceId}/payments`; `GET /invoices/{invoiceId}/reminders`; `GET /invoices/{invoiceId}/email-attempts`; V1.1 only: `GET /invoices/{invoiceId}/events`.

| State                     | Decision (one line)                                                                                                                                                                                                                                                                                                                       |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading (initial)         | Load the invoice through `GET /invoices/{invoiceId}` before rendering amounts or lifecycle actions; load payments/activity when their panels are selected.                                                                                                                                                                                |
| Loading (refetch)         | After Send, Resend, Void, or a payment action, refresh the invoice and affected panel without replacing the whole page with a blank state.                                                                                                                                                                                                |
| Empty (never had data)    | n/a: this is one invoice resource; an unknown or deleted invoice is a 404/not-found state, not an empty collection.                                                                                                                                                                                                                       |
| Empty (filtered to zero)  | n/a: invoice detail has no filterable collection; payment and activity empties are handled in their own tab screens (#19 and #21).                                                                                                                                                                                                        |
| Error (network)           | If the invoice itself cannot load, show a route-level retry state; if a secondary panel fails, keep invoice totals and the other panels visible.                                                                                                                                                                                          |
| Error (4xx), one per code | 400: invalid invoice ID/path; 401: redirect to sign-in with the invoice URL in `next`; 404: invoice unavailable; 409: action conflict such as already issued, already void, or not in a permitted lifecycle; 422: invalid action payload/business rule on Send/Resend/Void; 403 and 429: n/a because these endpoints do not declare them. |
| Error (5xx)               | Keep the invoice page usable and show an inline retry for the failed request; after an ambiguous action failure, reconcile the invoice and email-attempt/payment records before retrying.                                                                                                                                                 |
| Partial                   | If invoice detail succeeds but payments, reminders, or email attempts fail, render the core invoice and show Retry inside only the failed panel.                                                                                                                                                                                          |
| Success                   | Show immutable invoice snapshot, lifecycle, invoice number, server-calculated payment state/overdue flag, total and balance, plus actions allowed by the current state; expose history only in V1.1.                                                                                                                                      |
| Permission variant        | n/a: the single-owner API has no role or permission variants; a missing/expired session is a 401 handled by the private layout.                                                                                                                                                                                                           |
| Stale / conflict          | On 409, refetch the invoice and render its persisted lifecycle; never assume a Send/Void/payment action succeeded until the returned or reloaded state confirms it.                                                                                                                                                                       |
| Unsaved changes           | n/a: the base detail is read-only; editable fields live on Screen #14 and action forms live in their own modal/panel screens.                                                                                                                                                                                                             |
| Destructive confirm       | n/a: the Void confirmation is Screen #18 and payment reversal confirmation is Screen #20; this page only launches them.                                                                                                                                                                                                                   |
| Slow                      | Show a stable invoice skeleton initially; on panel/action refetch, keep the invoice visible and disable only the action currently pending.                                                                                                                                                                                                |
| Offline                   | Not supported in V1: show that the invoice state may be stale and block Send/Void/payment mutations until the server is reachable.                                                                                                                                                                                                        |

#### Screen: 15. Invoice line-item editor

Endpoints: `POST /invoices/{invoiceId}/line-items`; `PATCH /invoices/{invoiceId}/line-items/{lineItemId}`; `DELETE /invoices/{invoiceId}/line-items/{lineItemId}`.

| State                     | Decision (one line)                                                                                                                                                                                                                                                                                                                      |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading (initial)         | n/a: the contextual modal opens from an already-loaded draft editor; its parent route supplies the current invoice and line data.                                                                                                                                                                                                        |
| Loading (refetch)         | n/a: opening the modal does not fetch a separate resource; the save/delete request is covered by Slow and Error.                                                                                                                                                                                                                         |
| Empty (never had data)    | n/a: this modal edits or adds one line item; the no-lines-yet state belongs to the parent Create invoice draft screen (#12).                                                                                                                                                                                                             |
| Empty (filtered to zero)  | n/a: a single-line form has no filtered collection.                                                                                                                                                                                                                                                                                      |
| Error (network)           | Show a modal-level error and retain description, quantity, and unit price so the owner can retry without retyping.                                                                                                                                                                                                                       |
| Error (4xx), one per code | 400: malformed request/path; 401: route to sign-in with the parent invoice route in `next`; 404: invoice or line item no longer exists; 409: parent invoice is no longer draft or a line mutation conflicts with lifecycle; 422: invalid description/quantity/unit price; 403 and 429: n/a because these operations do not declare them. |
| Error (5xx)               | Keep the modal values and parent draft visible; refetch the invoice before retrying if the result of a mutation is uncertain.                                                                                                                                                                                                            |
| Partial                   | n/a: each add/update/delete is one mutation; the parent invoice is not partially replaced by a multi-endpoint load.                                                                                                                                                                                                                      |
| Success                   | Close the modal and update the parent line list and server-calculated totals from the mutation response or a fresh invoice read.                                                                                                                                                                                                         |
| Permission variant        | n/a: there is one owner role; draft lifecycle, not user role, determines whether edits are allowed.                                                                                                                                                                                                                                      |
| Stale / conflict          | On 409, close or disable the editor after refreshing the parent invoice; explain that sent/void invoices cannot have their lines changed.                                                                                                                                                                                                |
| Unsaved changes           | Confirm discard if the owner closes or navigates away with an edited description, quantity, or unit price.                                                                                                                                                                                                                               |
| Destructive confirm       | Confirm line removal and explain that the last remaining line cannot be deleted; use the declared DELETE operation only for a draft.                                                                                                                                                                                                     |
| Slow                      | Disable the active Add/Save/Remove control and show a local spinner; do not issue duplicate mutations.                                                                                                                                                                                                                                   |
| Offline                   | Not supported in V1: do not queue line mutations; retain current modal values and require a server-confirmed save.                                                                                                                                                                                                                       |

#### Screen: 16. Send invoice confirmation

Endpoints: `POST /invoices/{invoiceId}/send`.

| State                     | Decision (one line)                                                                                                                                                                                                                                                                                                                          |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading (initial)         | n/a: the confirmation modal opens from a loaded draft invoice; it does not load a second resource.                                                                                                                                                                                                                                           |
| Loading (refetch)         | Keep the reviewed invoice summary visible while the Send request is pending; disable the confirmation action.                                                                                                                                                                                                                                |
| Empty (never had data)    | n/a: this is a confirmation for one existing draft, not a collection.                                                                                                                                                                                                                                                                        |
| Empty (filtered to zero)  | n/a: there is no list or filter in the confirmation modal.                                                                                                                                                                                                                                                                                   |
| Error (network)           | Show an ambiguous-result message and reconcile `GET /invoices/{invoiceId}` plus `GET /invoices/{invoiceId}/email-attempts`; never blindly submit Send again.                                                                                                                                                                                 |
| Error (4xx), one per code | 400: malformed request/path; 401: re-authenticate and return to the saved draft; 404: invoice no longer exists; 409: already issued or another Send won the lock, open the existing issued result; 422: invoice is not valid to issue (for example missing/invalid line data); 403 and 429: n/a because `sendInvoice` does not declare them. |
| Error (5xx)               | Do not assume the issue transaction rolled back; refetch invoice lifecycle and email attempts, then use Resend only if the invoice is sent and another email attempt is intended.                                                                                                                                                            |
| Partial                   | The issue transaction and email provider outcome are represented separately: show the committed sent invoice even when the initial email attempt is recorded as failed.                                                                                                                                                                      |
| Success                   | Show the assigned `INV-YYYY-NNNN` number and the returned email-attempt status; a failed email still leaves the invoice sent and immutable, with Resend available.                                                                                                                                                                           |
| Permission variant        | n/a: the route is session-protected for the single owner and has no role-based action variant.                                                                                                                                                                                                                                               |
| Stale / conflict          | On 409, treat the invoice as already issued or no longer a draft; refresh the invoice and do not allocate another invoice number or call Send again.                                                                                                                                                                                         |
| Unsaved changes           | n/a: the modal confirms a saved draft and has no editable invoice fields; unsaved draft edits must be saved before this confirmation can open.                                                                                                                                                                                               |
| Destructive confirm       | Show the irreversible consequences before the final click: issue number allocation, immutable invoice contents/PDF, and the email result being recorded.                                                                                                                                                                                     |
| Slow                      | Keep Send disabled with an in-progress label; after a timeout, reconcile lifecycle and email attempts before offering another action.                                                                                                                                                                                                        |
| Offline                   | Not supported in V1: block issuance until the API is reachable; never queue an irreversible Send operation.                                                                                                                                                                                                                                  |

### A.2 Secondary screens (short matrix)

#### Screen: 4. Forgot password

Endpoints: `POST /auth/password-reset-requests`.

| State               | Decision (one line)                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | n/a: the public email form has no initial read request.                                                                                      |
| Empty               | n/a: this is a one-field form, not a list.                                                                                                   |
| Error               | 400/422: show safe email/request validation; 429: honor `Retry-After`; 500/network: show retry; never reveal whether the owner email exists. |
| Success             | Show the same neutral confirmation after the generic 202 response for known and unknown emails.                                              |
| Unsaved changes     | Keep the entered email while the page is active; confirm discard only if the user leaves with a non-empty email.                             |
| Destructive confirm | n/a: requesting a reset link does not change the current password or delete data.                                                            |

#### Screen: 5. Reset password

Endpoints: `POST /auth/password-reset`.

| State               | Decision (one line)                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | n/a: the email-link token is read from the route; the contract has no token-preflight GET endpoint (existing Finding #3).                                        |
| Empty               | n/a: this is a password form, not a list.                                                                                                                        |
| Error               | 400: malformed request; 422: invalid/expired/used token or invalid password fields; 429: honor `Retry-After`; 500/network: retry without exposing account state. |
| Success             | On 204, show password-updated confirmation and send the owner to Sign in because existing sessions are revoked.                                                  |
| Unsaved changes     | Clear password fields after a failed submit or navigation; never persist the reset token or password in local storage.                                           |
| Destructive confirm | n/a: password replacement is confirmed by the owner submitting the reset form; no separate data-deletion action exists.                                          |

#### Screen: 6. Sign out

Endpoints: `POST /auth/logout` (header action; no separate route).

| State               | Decision (one line)                                                                                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | Show a pending state on the Sign out action while the session-revocation request is in flight.                                                                                                 |
| Empty               | n/a: this is a header action, not a list or data screen.                                                                                                                                       |
| Error               | 401: treat the session as already unavailable and clear local private state; 500/network: clear local private state, route to Sign in, and show that server revocation could not be confirmed. |
| Success             | On 204, clear in-memory private data and route to `/sign-in`; do not leave private screens accessible through client-side navigation.                                                          |
| Unsaved changes     | n/a: sign-out itself has no form; a dirty editor should first show its own discard warning before logout is allowed.                                                                           |
| Destructive confirm | n/a: signing out is reversible by signing in again and does not delete business records.                                                                                                       |

#### Screen: 8. Create client

Endpoints: `POST /clients`.

| State               | Decision (one line)                                                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | n/a: the create form has no initial endpoint dependency.                                                                                                                                                      |
| Empty               | n/a: this is a create form, not a collection.                                                                                                                                                                 |
| Error               | 400: malformed request; 401: sign-in recovery; 422: field validation; 500/network: preserve all fields and reconcile the client list before retrying because create has no idempotency key (new Finding #11). |
| Success             | On 201, navigate to Client detail / edit for the new client and make it available in the invoice selector.                                                                                                    |
| Unsaved changes     | Confirm discard when leaving a non-empty client form before the create succeeds.                                                                                                                              |
| Destructive confirm | n/a: this form creates a client and offers no delete/archive action.                                                                                                                                          |

#### Screen: 9. Client detail / edit

Endpoints: `GET /clients/{clientId}`; `PATCH /clients/{clientId}`; `POST /clients/{clientId}/archive`.

| State               | Decision (one line)                                                                                                                                                                                             |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | Load the client by ID before showing editable fields or archive controls.                                                                                                                                       |
| Empty               | n/a: this is one client resource; a missing client is a 404 state, not an empty collection.                                                                                                                     |
| Error               | 400: invalid client ID; 401: sign-in recovery; 404: client no longer exists; 422: invalid update fields; 500/network: keep entered edits and show Retry; archive returns its declared 400/401/404/500 outcomes. |
| Success             | Show the persisted client details, payment terms, archive status, and the saved result after PATCH or archive.                                                                                                  |
| Unsaved changes     | Confirm discard if contact, billing, or payment-term fields have changed since the last successful save.                                                                                                        |
| Destructive confirm | Confirm Archive with the client name and explain that the client is excluded from active selectors but financial records remain retained.                                                                       |

#### Screen: 10. Client invoices and balance

Endpoints: `GET /clients/{clientId}/invoices`.

| State               | Decision (one line)                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | Show invoice-row skeletons and a balance placeholder while the client-scoped invoice list loads.                                                                  |
| Empty               | When the client has no invoices, show 'No invoices for this client yet' and a link to Create invoice.                                                             |
| Error               | 400: invalid page/ID syntax; 401: sign-in recovery; 404: client not found; 500/network: keep the client context and show Retry; the endpoint declares no 409/422. |
| Success             | Show the client invoices, pagination, and the returned `totalUnpaidBalance`; do not calculate an authoritative balance from only the current page.                |
| Unsaved changes     | n/a: this screen is a read-only invoice list and balance view.                                                                                                    |
| Destructive confirm | n/a: no destructive action is available from the client invoice list.                                                                                             |

#### Screen: 11. Invoice list

Endpoints: `GET /invoices`.

| State               | Decision (one line)                                                                                                                                                                          |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | Show invoice-row skeletons while loading the first page or restoring the URL-backed filters.                                                                                                 |
| Empty               | Never had invoices: show 'No invoices yet' with Create invoice; filtered to zero: show 'No invoices match these filters' with Clear filters.                                                 |
| Error               | 400: invalid query syntax or date/filter values; 401: sign-in recovery preserving the URL; 500/network: retain filter state and show Retry; this list endpoint does not declare 404/409/422. |
| Success             | Show invoice number/draft marker, client, lifecycle, payment state, due date, total and overdue indicator with pagination.                                                                   |
| Unsaved changes     | n/a: the list is read-only; page and filters are URL-backed and survive refresh.                                                                                                             |
| Destructive confirm | n/a: Void and Reverse are launched from invoice detail and require their own confirmation screens.                                                                                           |

#### Screen: 14. Edit draft invoice

Endpoints: `GET /invoices/{invoiceId}`; `PATCH /invoices/{invoiceId}`.

| State               | Decision (one line)                                                                                                                                                                                          |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | Load the invoice by ID and verify `lifecycle = draft` before enabling header fields.                                                                                                                         |
| Empty               | n/a: this is one existing invoice edit form, not a collection.                                                                                                                                               |
| Error               | 400: malformed ID/body; 401: sign-in recovery; 404: invoice missing; 409: invoice is no longer an editable draft; 422: invalid header/date fields; 500/network: retain form values and refetch before retry. |
| Success             | After PATCH, show the saved draft with server-calculated amounts and preserve the invoice ID/route.                                                                                                          |
| Unsaved changes     | Warn before navigation or switching invoice if header fields or line items have changed since last save.                                                                                                     |
| Destructive confirm | n/a: the edit form does not delete or void the invoice; those actions are separate.                                                                                                                          |

#### Screen: 17. Resend invoice

Endpoints: `POST /invoices/{invoiceId}/resend`.

| State               | Decision (one line)                                                                                                                                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | n/a: the dialog opens from a loaded sent invoice; it does not fetch a separate resource.                                                                                                                                                  |
| Empty               | n/a: this is a one-recipient dialog, not a list.                                                                                                                                                                                          |
| Error               | 400: malformed request; 401: sign-in recovery; 404: invoice missing; 409: invoice is not resendable; 422: invalid replacement email; 500/network: inspect email attempts before retry because resend has no idempotency key (Finding #6). |
| Success             | Show the new EmailAttempt result and confirm that the stored PDF and original invoice snapshot remain unchanged.                                                                                                                          |
| Unsaved changes     | Confirm discard if a replacement recipient email has been entered and the dialog is closed before sending.                                                                                                                                |
| Destructive confirm | n/a: resend records a new delivery attempt but does not alter or void the invoice.                                                                                                                                                        |

#### Screen: 18. Void invoice confirmation

Endpoints: `POST /invoices/{invoiceId}/void`.

| State               | Decision (one line)                                                                                                                                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | n/a: the confirmation opens from a loaded sent invoice; current payment state is already displayed in the parent.                                                                                                          |
| Empty               | n/a: this is a confirmation for one invoice, not a collection.                                                                                                                                                             |
| Error               | 400: malformed path; 401: sign-in recovery; 404: invoice missing; 409: invoice is not sent or has an unreversed payment; 422: invalid request/business validation; 500/network: refetch invoice and payments before retry. |
| Success             | Show the persisted `void` lifecycle, preserve the invoice number/PDF/history, and disable further payment/reminder actions.                                                                                                |
| Unsaved changes     | n/a: the confirmation has no editable business fields.                                                                                                                                                                     |
| Destructive confirm | This is the required final confirmation: state that the invoice is permanently voided and all payments must be reversed first; require an explicit Void action.                                                            |

#### Screen: 19. Invoice payments panel

Endpoints: `GET /invoices/{invoiceId}/payments`; `POST /invoices/{invoiceId}/payments` for the Record payment action.

| State               | Decision (one line)                                                                                                                                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | Load the payment ledger and invoice balance; show row skeletons and do not infer a zero balance before the response.                                                                                                                                               |
| Empty               | If there are no payment rows, show 'No payments recorded' and the Record payment action while the invoice is payable.                                                                                                                                              |
| Error               | 400: invalid invoice path/body; 401: sign-in recovery; 404: invoice/payment parent missing; 409: payment is not allowed for the current invoice lifecycle; 422: amount is non-positive or exceeds remaining balance; 500/network: refetch the ledger before retry. |
| Success             | Show each payment and its reversal state, the server-returned balance, and the new row after a successful payment.                                                                                                                                                 |
| Unsaved changes     | Confirm discard if amount, date, method, or note has been entered in the Record payment modal and it is closed before saving.                                                                                                                                      |
| Destructive confirm | n/a: recording a payment is additive; full reversals are handled by Screen #20.                                                                                                                                                                                    |

#### Screen: 20. Reverse payment confirmation

Endpoints: `POST /payments/{paymentId}/reverse`.

| State               | Decision (one line)                                                                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | n/a: the payment row and invoice context are already loaded in the parent payments panel.                                                                                                                        |
| Empty               | n/a: this confirmation is for one existing payment.                                                                                                                                                              |
| Error               | 400: malformed request; 401: sign-in recovery; 404: payment not found; 409: payment already reversed or invoice state conflicts; 422: invalid reversal reason; 500/network: refetch the ledger before repeating. |
| Success             | Show the original payment as reversed, retain its record, and update the server-calculated invoice balance.                                                                                                      |
| Unsaved changes     | Confirm discard if the reversal reason was entered and the dialog closes before submission.                                                                                                                      |
| Destructive confirm | Require explicit confirmation showing payment amount/date and explaining that a full additive reversal is recorded and the original payment is not deleted.                                                      |

#### Screen: 21. Reminder and email-delivery activity

Endpoints: `GET /invoices/{invoiceId}/reminders`; `GET /invoices/{invoiceId}/email-attempts`.

| State               | Decision (one line)                                                                                                                                             |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | Load reminder stages and email attempts as separate read panels; show independent skeletons so one can succeed while the other retries.                         |
| Empty               | Show separate first-use messages for no reminder stages recorded yet and no email attempts recorded yet; do not confuse an empty history with a failed request. |
| Error               | 400: invalid invoice ID; 401: sign-in recovery; 404: invoice missing; 500/network: show Retry only in the affected activity panel.                              |
| Success             | Show the fixed four reminder stages and chronological initial-send/resend/reminder email attempts, including failed attempts and timestamps.                    |
| Unsaved changes     | n/a: both panels are read-only activity records.                                                                                                                |
| Destructive confirm | n/a: activity records are retained and the API provides no delete action.                                                                                       |

#### Screen: 22. Invoice PDF access

Endpoints: `GET /invoices/{invoiceId}/pdf?accessToken=...` using the single-use, 10-minute bearer token created by `POST /invoices/{invoiceId}/pdf-access-link`.

| State               | Decision (one line)                                                                                                                                                                                                                              |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | Show a document-loading state while the bearer link is redeemed and the stored PDF is returned.                                                                                                                                                  |
| Empty               | n/a: a PDF response is either available or an explicit error; it is not an empty collection.                                                                                                                                                     |
| Error               | 400: malformed invoice/path; 401: missing or invalid token; 404: invoice/token mismatch or invoice missing; 410: token expired or already redeemed; 500/network: show a neutral document-unavailable message and ask the owner for a fresh link. |
| Success             | Render/download the byte-identical stored invoice PDF after the first successful token redemption; do not require an owner session.                                                                                                              |
| Unsaved changes     | n/a: recipients cannot edit invoice data from the PDF access route.                                                                                                                                                                              |
| Destructive confirm | n/a: token redemption is a controlled single-use read, not a user-triggered deletion.                                                                                                                                                            |

#### Screen: 23. Studio settings

Endpoints: `GET /settings/studio`; `PATCH /settings/studio`; `PUT /settings/studio/logo`.

| State               | Decision (one line)                                                                                                                                                                           |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | Load saved studio identity, payment instructions, sender/reply-to settings, and current logo before enabling edits.                                                                           |
| Empty               | n/a: the singleton owner has a settings resource; optional fields may be blank but the screen itself is not an empty list.                                                                    |
| Error               | 400: malformed body/upload; 401: sign-in recovery; 413: file too large; 415: unsupported file type; 422: invalid settings/field values; 500/network: keep current form values and show Retry. |
| Success             | Show the values returned after PATCH and the accepted logo after upload; reflect the persisted values in the next generated invoice.                                                          |
| Unsaved changes     | Warn before leaving if settings fields or logo selection differ from the last successful save.                                                                                                |
| Destructive confirm | n/a: replacing the logo/settings is an update, and the contract has no destructive account-delete action.                                                                                     |

#### Screen: 24. Operational alerts list

Endpoints: `GET /operational-alerts`.

| State               | Decision (one line)                                                                                                                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | Show alert-row skeletons while loading the selected status and page.                                                                                                         |
| Empty               | Never had open alerts: show 'No open alerts' and explain that failures will appear here; filtered to zero: show 'No alerts in this status' with a status reset action.       |
| Error               | 400: invalid status/page query; 401: sign-in recovery; 500/network: preserve status and page in the URL and show Retry.                                                      |
| Success             | Show alert status, type, timestamp, and available detail action with pagination; do not infer invoice association if the response does not include it (existing Finding #2). |
| Unsaved changes     | n/a: the alert list is read-only; status and pagination filters are URL-backed.                                                                                              |
| Destructive confirm | n/a: dismissal occurs on Alert detail and is a status change, not record deletion.                                                                                           |

#### Screen: 25. Operational alert detail

Endpoints: `GET /operational-alerts/{alertId}`; `POST /operational-alerts/{alertId}/dismiss`.

| State               | Decision (one line)                                                                                                                                                   |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Loading             | Load the alert by ID before showing its details or Dismiss action.                                                                                                    |
| Empty               | n/a: this is one alert resource; missing IDs produce 404 rather than an empty detail.                                                                                 |
| Error               | 400: malformed alert ID; 401: sign-in recovery; 404: alert no longer exists; 409: already dismissed or state conflict; 500/network: show Retry and retain navigation. |
| Success             | Show the persisted alert details and its open/dismissed/resolved state; after dismissal, return to the list or show the updated state.                                |
| Unsaved changes     | n/a: the detail screen has no free-form editable fields.                                                                                                              |
| Destructive confirm | n/a: dismissal changes alert status but does not delete the alert or retained email/payment records.                                                                  |

#### Screen: 26. Financial dashboard (V1.1)

Endpoints: `GET /dashboard/summary`; `GET /dashboard/overdue-invoices`; `GET /dashboard/upcoming-retainers`.

| State               | Decision (one line)                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | n/a in the V1 prototype: this entire screen is approved V1.1 scope and is deferred; do not call its endpoints in V1.                       |
| Empty               | n/a in the V1 prototype: the screen is deferred to V1.1; its first-use/filtered-empty states will be decided when that release is planned. |
| Error               | n/a in the V1 prototype: no V1 request is made for this deferred screen; error mapping is deferred with the V1.1 implementation.           |
| Success             | n/a in the V1 prototype: do not expose or imply this V1.1 capability as available before its release is approved for implementation.       |
| Unsaved changes     | n/a in the V1 prototype: this V1.1 screen and its forms are not built in this release.                                                     |
| Destructive confirm | n/a in the V1 prototype: this V1.1 screen and its actions are deferred; no V1 destructive control is shown.                                |

#### Screen: 27. Invoice event history (V1.1)

Endpoints: `GET /invoices/{invoiceId}/events`.

| State               | Decision (one line)                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | n/a in the V1 prototype: this entire screen is approved V1.1 scope and is deferred; do not call its endpoints in V1.                       |
| Empty               | n/a in the V1 prototype: the screen is deferred to V1.1; its first-use/filtered-empty states will be decided when that release is planned. |
| Error               | n/a in the V1 prototype: no V1 request is made for this deferred screen; error mapping is deferred with the V1.1 implementation.           |
| Success             | n/a in the V1 prototype: do not expose or imply this V1.1 capability as available before its release is approved for implementation.       |
| Unsaved changes     | n/a in the V1 prototype: this V1.1 screen and its forms are not built in this release.                                                     |
| Destructive confirm | n/a in the V1 prototype: this V1.1 screen and its actions are deferred; no V1 destructive control is shown.                                |

#### Screen: 28. Client reminder controls (V1.1)

Endpoints: `GET /clients/{clientId}/reminder-settings`; `PATCH /clients/{clientId}/reminder-settings`; `POST /clients/{clientId}/reminder-pauses`; `POST /clients/{clientId}/reminder-pauses/{pauseId}/resume`.

| State               | Decision (one line)                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | n/a in the V1 prototype: this entire screen is approved V1.1 scope and is deferred; do not call its endpoints in V1.                       |
| Empty               | n/a in the V1 prototype: the screen is deferred to V1.1; its first-use/filtered-empty states will be decided when that release is planned. |
| Error               | n/a in the V1 prototype: no V1 request is made for this deferred screen; error mapping is deferred with the V1.1 implementation.           |
| Success             | n/a in the V1 prototype: do not expose or imply this V1.1 capability as available before its release is approved for implementation.       |
| Unsaved changes     | n/a in the V1 prototype: this V1.1 screen and its forms are not built in this release.                                                     |
| Destructive confirm | n/a in the V1 prototype: this V1.1 screen and its actions are deferred; no V1 destructive control is shown.                                |

#### Screen: 29. Reminder templates (V1.1)

Endpoints: `GET /reminder-templates`; `PATCH /reminder-templates/{stage}`.

| State               | Decision (one line)                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | n/a in the V1 prototype: this entire screen is approved V1.1 scope and is deferred; do not call its endpoints in V1.                       |
| Empty               | n/a in the V1 prototype: the screen is deferred to V1.1; its first-use/filtered-empty states will be decided when that release is planned. |
| Error               | n/a in the V1 prototype: no V1 request is made for this deferred screen; error mapping is deferred with the V1.1 implementation.           |
| Success             | n/a in the V1 prototype: do not expose or imply this V1.1 capability as available before its release is approved for implementation.       |
| Unsaved changes     | n/a in the V1 prototype: this V1.1 screen and its forms are not built in this release.                                                     |
| Destructive confirm | n/a in the V1 prototype: this V1.1 screen and its actions are deferred; no V1 destructive control is shown.                                |

#### Screen: 30. Retainer list (V1.1)

Endpoints: `GET /retainers`.

| State               | Decision (one line)                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | n/a in the V1 prototype: this entire screen is approved V1.1 scope and is deferred; do not call its endpoints in V1.                       |
| Empty               | n/a in the V1 prototype: the screen is deferred to V1.1; its first-use/filtered-empty states will be decided when that release is planned. |
| Error               | n/a in the V1 prototype: no V1 request is made for this deferred screen; error mapping is deferred with the V1.1 implementation.           |
| Success             | n/a in the V1 prototype: do not expose or imply this V1.1 capability as available before its release is approved for implementation.       |
| Unsaved changes     | n/a in the V1 prototype: this V1.1 screen and its forms are not built in this release.                                                     |
| Destructive confirm | n/a in the V1 prototype: this V1.1 screen and its actions are deferred; no V1 destructive control is shown.                                |

#### Screen: 31. Create retainer (V1.1)

Endpoints: `GET /clients` (reuse the existing active-client list endpoint for the selector; see Finding #12); `POST /retainers`.

| State               | Decision (one line)                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | n/a in the V1 prototype: this entire screen is approved V1.1 scope and is deferred; do not call its endpoints in V1.                       |
| Empty               | n/a in the V1 prototype: the screen is deferred to V1.1; its first-use/filtered-empty states will be decided when that release is planned. |
| Error               | n/a in the V1 prototype: no V1 request is made for this deferred screen; error mapping is deferred with the V1.1 implementation.           |
| Success             | n/a in the V1 prototype: do not expose or imply this V1.1 capability as available before its release is approved for implementation.       |
| Unsaved changes     | n/a in the V1 prototype: this V1.1 screen and its forms are not built in this release.                                                     |
| Destructive confirm | n/a in the V1 prototype: this V1.1 screen and its actions are deferred; no V1 destructive control is shown.                                |

#### Screen: 32. Retainer detail / edit / billing (V1.1)

Endpoints: `GET /retainers/{retainerId}`; `PATCH /retainers/{retainerId}`; `POST /retainers/{retainerId}/pause`; `POST /retainers/{retainerId}/resume`; `GET /retainers/{retainerId}/billings`.

| State               | Decision (one line)                                                                                                                        |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Loading             | n/a in the V1 prototype: this entire screen is approved V1.1 scope and is deferred; do not call its endpoints in V1.                       |
| Empty               | n/a in the V1 prototype: the screen is deferred to V1.1; its first-use/filtered-empty states will be decided when that release is planned. |
| Error               | n/a in the V1 prototype: no V1 request is made for this deferred screen; error mapping is deferred with the V1.1 implementation.           |
| Success             | n/a in the V1 prototype: do not expose or imply this V1.1 capability as available before its release is approved for implementation.       |
| Unsaved changes     | n/a in the V1 prototype: this V1.1 screen and its forms are not built in this release.                                                     |
| Destructive confirm | n/a in the V1 prototype: this V1.1 screen and its actions are deferred; no V1 destructive control is shown.                                |

### A.3 Static screens

| Screen           | What the user sees                                                                                                                                                        | Action that gets them out                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| 33. Not found    | A neutral 'That page or resource could not be found' message; do not expose protected resource details from an invalid or unauthorized deep link.                         | Return to the app home (`/`) or use the browser Back action.                 |
| 34. Unauthorized | 'You do not have access to this page.' The current API has no 403 or role tiers, so this is a defensive frontend/future-contract screen, not a current owner-role branch. | Return to `/` when a valid owner session exists, otherwise go to `/sign-in`. |
| 35. Global error | 'Something went wrong.' No stack trace, request token, or internal error detail is shown.                                                                                 | Retry the route or return to `/`.                                            |

### A.4 Error code coverage check

The grid contains one row per **unique endpoint** consumed by a primary-flow screen. Columns are the union of the error statuses declared by those operations plus 403 to make the single-owner permission decision explicit. `cannot occur` means that status is not declared for that operation; it is not a promise that an arbitrary proxy or network failure cannot happen. All 500 responses are shown in the exact 500 column. The V1.1 invoice-event operation is included because Step 1 lists it on Invoice detail, but its use remains deferred.

| Endpoint                                               | 400                                                              | 401                                              | 403                                       | 404                                              | 409                                                          | 422                                                | 429                                                   | 500                                                        |
| ------------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------ | -------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------- |
| `GET /auth/me`                                         | cannot occur: not declared                                       | handled: App entry / session restoration         | cannot occur: single-owner API has no 403 | cannot occur: no 404 declared                    | cannot occur: read-only endpoint                             | cannot occur: not declared                         | cannot occur: not declared                            | handled: App entry / session restoration                   |
| `GET /operational-alerts`                              | handled: App entry alert panel                                   | handled: App entry alert panel                   | cannot occur: single-owner API has no 403 | cannot occur: not declared                       | cannot occur: read-only list                                 | cannot occur: not declared                         | cannot occur: not declared                            | handled: App entry alert panel                             |
| `POST /auth/login`                                     | handled: Sign in form                                            | handled: generic invalid-credentials state       | cannot occur: no role/permission tiers    | cannot occur: no resource ID and not declared    | cannot occur: not declared                                   | handled: Sign in field/form validation             | handled: Sign in rate-limit state using `Retry-After` | handled: Sign in retry state                               |
| `GET /clients`                                         | handled: Clients list query correction                           | handled: Clients list sign-in redirect           | cannot occur: single-owner API has no 403 | cannot occur: list endpoint does not declare 404 | cannot occur: read-only list                                 | cannot occur: not declared                         | cannot occur: not declared                            | handled: Clients list retry state                          |
| `POST /invoices`                                       | handled: Create invoice malformed-request state                  | handled: Create invoice sign-in redirect         | cannot occur: single-owner API has no 403 | handled: selected client not found               | handled: archived client (`CLIENT_ARCHIVED`)                 | handled: invoice field/business validation         | cannot occur: not declared                            | handled: ambiguous create result; reconcile before retry   |
| `GET /invoices/{invoiceId}`                            | handled: Invoice detail invalid ID                               | handled: Invoice detail sign-in redirect         | cannot occur: single-owner API has no 403 | handled: invoice not found                       | cannot occur: read-only lookup                               | cannot occur: not declared                         | cannot occur: not declared                            | handled: Invoice detail retry state                        |
| `POST /invoices/{invoiceId}/send`                      | handled: Send confirmation malformed path/request                | handled: Send confirmation sign-in recovery      | cannot occur: single-owner API has no 403 | handled: invoice not found                       | handled: already issued/concurrent Send                      | handled: issue precondition/business validation    | cannot occur: not declared                            | handled: reconcile invoice and email attempt before action |
| `POST /invoices/{invoiceId}/resend`                    | handled: Resend dialog malformed request                         | handled: Resend dialog sign-in recovery          | cannot occur: single-owner API has no 403 | handled: invoice not found                       | handled: invoice not resendable                              | handled: replacement-recipient/business validation | cannot occur: not declared                            | handled: inspect email attempts before retry               |
| `POST /invoices/{invoiceId}/void`                      | handled: Void confirmation malformed path                        | handled: Void confirmation sign-in recovery      | cannot occur: single-owner API has no 403 | handled: invoice not found                       | handled: invoice state/payment reversal conflict             | handled: void request validation                   | cannot occur: not declared                            | handled: reload invoice/payments before retry              |
| `POST /invoices/{invoiceId}/pdf-access-link`           | handled: Invoice detail invalid request/path                     | handled: owner session missing/expired           | cannot occur: single-owner API has no 403 | handled: invoice not found                       | handled: link cannot be created in current invoice state     | cannot occur: not declared                         | cannot occur: not declared                            | handled: Invoice detail link-creation retry                |
| `GET /invoices/{invoiceId}/payments`                   | handled: Invoice payments panel invalid path                     | handled: Invoice payments panel sign-in recovery | cannot occur: single-owner API has no 403 | handled: invoice not found                       | cannot occur: read-only list                                 | cannot occur: not declared                         | cannot occur: not declared                            | handled: Invoice payments panel retry                      |
| `GET /invoices/{invoiceId}/reminders`                  | handled: Reminder activity invalid path                          | handled: Reminder activity sign-in recovery      | cannot occur: single-owner API has no 403 | handled: invoice not found                       | cannot occur: read-only list                                 | cannot occur: not declared                         | cannot occur: not declared                            | handled: Reminder activity retry                           |
| `GET /invoices/{invoiceId}/email-attempts`             | handled: Email activity invalid path                             | handled: Email activity sign-in recovery         | cannot occur: single-owner API has no 403 | handled: invoice not found                       | cannot occur: read-only list                                 | cannot occur: not declared                         | cannot occur: not declared                            | handled: Email activity retry                              |
| `GET /invoices/{invoiceId}/events` (V1.1)              | handled: Invoice event history invalid path when V1.1 is enabled | handled: owner session missing/expired           | cannot occur: single-owner API has no 403 | handled: invoice not found                       | cannot occur: read-only history                              | cannot occur: not declared                         | cannot occur: not declared                            | handled: V1.1 history retry; endpoint remains deferred     |
| `POST /invoices/{invoiceId}/line-items`                | handled: Line-item editor malformed request/path                 | handled: owner session missing/expired           | cannot occur: single-owner API has no 403 | handled: invoice not found                       | handled: parent invoice is not draft                         | handled: line-item field validation                | cannot occur: not declared                            | handled: Line-item editor retry/reconcile                  |
| `PATCH /invoices/{invoiceId}/line-items/{lineItemId}`  | handled: Line-item editor malformed request/path                 | handled: owner session missing/expired           | cannot occur: single-owner API has no 403 | handled: invoice or line item not found          | handled: parent invoice is not draft                         | handled: partial line-item field validation        | cannot occur: not declared                            | handled: Line-item editor retry/reconcile                  |
| `DELETE /invoices/{invoiceId}/line-items/{lineItemId}` | handled: Line-item editor malformed path                         | handled: owner session missing/expired           | cannot occur: single-owner API has no 403 | handled: invoice or line item not found          | handled: parent invoice is not draft / last-line restriction | cannot occur: endpoint does not declare 422        | cannot occur: not declared                            | handled: Line-item editor retry/reconcile                  |

**Coverage result:** no primary-flow endpoint has an empty declared-error set, and no cell is blank. The contract's endpoint-specific error declarations are mapped above; statuses not declared for a particular operation are explicitly marked `cannot occur` for that operation. Statuses on non-primary screens (for example PDF 410 and logo 413/415) are mapped in the corresponding A.2 screen error decision.

### A.5 Deferred decisions

| Screen                                       | State / decision           | What is deferred or not supported                                                                             | Why                                                                                                                                             |
| -------------------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 1, 2, 3, 7, 12, 13, 15, 16                   | Offline                    | Offline data cache, queued writes, and offline submission are not supported in V1.                            | Financial/session actions must be server-confirmed; no offline/PWA requirement or conflict-resolution contract is approved.                     |
| 3. Sign up (not available in approved scope) | Registration               | Self-service registration is not supported; retain only the static explanation and Sign in link.              | The ERD enforces one owner and the API has no registration endpoint; existing Finding #1 requires deployment provisioning.                      |
| 26. Financial dashboard (V1.1)               | Entire screen              | Defer all dashboard states and endpoints to V1.1.                                                             | The dashboard is explicitly Should/V1.1, not part of the V1 Must release.                                                                       |
| 27. Invoice event history (V1.1)             | Entire screen              | Defer the history page and `GET /invoices/{invoiceId}/events` to V1.1.                                        | Full invoice event-history UI is V1.1; event records remain persisted as specified.                                                             |
| 28. Client reminder controls (V1.1)          | Entire screen              | Defer pause/resume controls and pause-history UI to V1.1.                                                     | Reminder pause controls are Should/V1.1; existing Finding #4 still requires one canonical API workflow.                                         |
| 29. Reminder templates (V1.1)                | Entire screen              | Defer template listing and editing to V1.1.                                                                   | V1 uses four fixed default templates; editing subject/body is Should/V1.1.                                                                      |
| 30. Retainer list (V1.1)                     | Entire screen              | Defer retainer list and its states to V1.1.                                                                   | Monthly retainers are not part of V1 Must.                                                                                                      |
| 31. Create retainer (V1.1)                   | Entire screen              | Defer retainer form and create operation to V1.1.                                                             | Retainers are Should/V1.1; the existing quantity precision and retainer VAT assumptions remain open under Step 1 Findings #8 and #9.            |
| 32. Retainer detail / edit / billing (V1.1)  | Entire screen              | Defer retainer edits, pause/resume actions, and billing list to V1.1.                                         | Retainers and their controls are Should/V1.1; one open pause per retainer is enforced by the contract/ERD.                                      |
| 5. Reset password                            | Token preflight            | No pre-submit token-validation view is available; submit the reset form and handle the declared 422 response. | The contract has no validation GET; this remains the existing Step 1 Finding #3, not a new endpoint invented by the frontend.                   |
| 31. Create retainer                          | Client selector dependency | Reuse `GET /clients` for the active-client selector when V1.1 is planned; do not add a new clients endpoint.  | Step 1's screen row listed only `POST /retainers`, although the request needs a client reference; record the mapping correction as Finding #12. |

### A.6 Route count

The count below is the number of non-`n/a` state decisions in A.1 and A.2, plus the three static screens in A.3. A deferred V1.1 screen is not counted as a Step 3 V1 gallery route because every state in its short block is explicitly `n/a` for the V1 prototype.

|                                         |   Count |
| --------------------------------------- | ------: |
| Primary-flow state routes               |      71 |
| Secondary state routes                  |      62 |
| Static screens                          |       3 |
| **Total routes for the Step 3 gallery** | **136** |

---

## Part B: Routing and URL state

### B.1 Route tree

The route groups separate public recovery routes from owner-only application routes. The `(private)` layout is the single owner-session guard and owns the signed-in navigation. The public PDF download endpoint is served by the API and bypasses the app layout; it is authorized by its one-time bearer token rather than by an owner session.

```text
app/
  layout.tsx                                  root html/body; global error/offline banner shell
  (public)/
    layout.tsx                                public header; no private data and no owner-session guard
    sign-in/page.tsx                          Screen #2 - Sign in
    sign-up/page.tsx                          Screen #3 - Sign up (static unavailable notice)
    forgot-password/page.tsx                  Screen #4 - Forgot password
    reset-password/page.tsx                   Screen #5 - Reset password (?token=...)
    unauthorized/page.tsx                     Screen #34 - Unauthorized fallback
  (private)/
    layout.tsx                                owner-session check once via GET /auth/me; owns private nav
    page.tsx                                  Screen #1 - App entry / session restoration and V1 alert panel
    clients/page.tsx                          Screen #7 - Clients list
    clients/new/page.tsx                      Screen #8 - Create client
    clients/[clientId]/page.tsx               Screen #9 - Client detail / edit
    clients/[clientId]/invoices/page.tsx      Screen #10 - Client invoices and balance
    clients/[clientId]/reminders/page.tsx     Screen #28 - Client reminder controls (V1.1, hidden/deferred)
    invoices/page.tsx                         Screen #11 - Invoice list
    invoices/new/page.tsx                     Screen #12 - Create invoice draft
    invoices/[invoiceId]/page.tsx             Screen #13 - Invoice detail; owns action dialogs/tabs
    invoices/[invoiceId]/edit/page.tsx        Screen #14 - Edit draft invoice
    invoices/[invoiceId]/history/page.tsx     Screen #27 - Invoice event history (V1.1, hidden/deferred)
    settings/studio/page.tsx                  Screen #23 - Studio settings
    settings/reminder-templates/page.tsx      Screen #29 - Reminder templates (V1.1, hidden/deferred)
    operational-alerts/page.tsx               Screen #24 - Operational alerts list
    operational-alerts/[alertId]/page.tsx     Screen #25 - Operational alert detail
    dashboard/page.tsx                        Screen #26 - Financial dashboard (V1.1, hidden/deferred)
    retainers/page.tsx                        Screen #30 - Retainer list (V1.1, hidden/deferred)
    retainers/new/page.tsx                    Screen #31 - Create retainer (V1.1, hidden/deferred)
    retainers/[retainerId]/page.tsx           Screen #32 - Retainer detail / edit / billing (V1.1, hidden/deferred)
  not-found.tsx                               Screen #33 - Not found
  error.tsx                                   Screen #35 - Global error

API route, not a Next.js page:
  GET /api/v1/invoices/{invoiceId}/pdf?accessToken=... Screen #22 - Invoice PDF access (one-time bearer token)

No separate pages/routes are created for Screen #6 Sign out, #15 Invoice line-item editor,
#16 Send invoice confirmation, #17 Resend invoice, #18 Void invoice confirmation,
#19 Invoice payments panel, #20 Reverse payment confirmation, or #21 Reminder and email-delivery
activity. They remain contextual header actions, dialogs, or tabs on the parent routes defined in Step 1.
```

**Route consistency note:** route groups do not add URL segments. `/` is implemented only once under `(private)`; it is the authenticated app entry. If the owner has no valid session, the `(private)` layout redirects to `/sign-in?next=%2F` without rendering private data.

### B.2 Layout ownership

| Concern                               | Owned by                                                                                             | Notes                                                                                                                                                                                                       |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Auth check (redirect when no session) | `app/(private)/layout.tsx`                                                                           | Call `GET /auth/me` once at the private layout boundary; on 401, clear private client state and redirect to `/sign-in?next=<encoded relative path and search>`; do not repeat the same guard in every page. |
| Navigation                            | `app/(private)/layout.tsx` for owner navigation; `app/(public)/layout.tsx` for public recovery links | Private navigation exposes only V1 destinations; V1.1 links stay hidden until their release is enabled. Public navigation contains Sign in and Forgot password only.                                        |
| Global error boundary                 | `app/error.tsx`                                                                                      | Catch unexpected Next.js rendering errors; originating screens handle declared API 4xx/5xx states locally.                                                                                                  |
| Offline / global banners              | Root `app/layout.tsx`                                                                                | A small global offline/network banner may appear without exposing cached private data; offline mutation queues are not supported in V1.                                                                     |

### B.3 URL state per list screen

| Screen                                               | In the URL (search params)                                                                             | Component state only               | Why the split                                                                                                                                                |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Clients list (#7)                                    | `page`, `pageSize`, `search`, `includeArchived`                                                        | Focused row / transient menu state | All four are declared by `GET /clients`; refresh and paste must preserve the same query and page.                                                            |
| Client invoices and balance (#10)                    | `page`, `pageSize`                                                                                     | Focused invoice row                | `GET /clients/{clientId}/invoices` declares pagination but no search/filter/sort params; do not invent them.                                                 |
| Invoice list (#11)                                   | `page`, `pageSize`, `clientId`, `lifecycle`, `paymentState`, `overdue`, `fromIssueDate`, `toIssueDate` | Temporary row menu/selection       | These are the exact `GET /invoices` query params; there is no sort parameter in the contract, so server ordering is used and no client-only sort is offered. |
| Invoice detail / payments / activity (#13, #19, #21) | `tab=overview                                                                                          | payments                           | activity`on`/invoices/[invoiceId]`                                                                                                                           | Open modal (line editor, send, resend, void, reverse), typed form values, expanded activity row | A selected tab should survive refresh; contextual dialogs remain local and are not independent deep links, consistent with Step 1 B.3. |
| Operational alerts list (#24)                        | `status`, `page`, `pageSize`                                                                           | Focused alert row                  | `GET /operational-alerts` declares the three query params; refresh/paste must preserve the selected status and page.                                         |
| Financial dashboard overdue list (#26, V1.1)         | `page`, `pageSize` for `GET /dashboard/overdue-invoices`                                               | Expanded summary card              | The overdue endpoint is paginated; keep the page in the URL when the V1.1 screen is implemented.                                                             |
| Financial dashboard upcoming retainers (#26, V1.1)   | None                                                                                                   | Expanded upcoming-retainer item    | `GET /dashboard/upcoming-retainers` declares no query params; the list is a fixed next-seven-days result.                                                    |
| Retainer list (#30, V1.1)                            | `active`                                                                                               | Focused retainer row               | `GET /retainers` declares `active`; it has no page/sort params, so do not invent them.                                                                       |
| Retainer billing tab (#32, V1.1)                     | None                                                                                                   | Expanded billing row               | `GET /retainers/{retainerId}/billings` declares no query params; render its returned billing records without inventing pagination/filter/sort state.         |
| Invoice event history (#27, V1.1)                    | `page` only if a future contract revision adds pagination; currently none                              | Expanded event detail              | `GET /invoices/{invoiceId}/events` currently has no pagination/query params; keep the current ordered history view and do not invent parameters.             |

**URL rule:** every filter, pagination value, and selected tab that changes what the owner expects to see after refresh is encoded in the URL. Form values, open dialogs, hover/focus, expanded rows, and transient selections remain component state because they are not independently addressable resources under the approved contract.

### B.4 Back-button behavior

| Situation                      | Decision                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Back while a modal is open     | Opening a contextual modal adds a transient, non-shareable history entry; Back consumes that entry, closes the modal, and leaves the parent invoice/draft URL unchanged. Modal contents are not restored by a pasted URL, matching Step 1's non-deep-linkable modal decision. If the modal is dirty, show its discard confirmation before closing. |
| Back inside a multi-step form  | n/a: the approved V1 forms are single-page forms, not multi-step wizards; the browser Back action follows route history after the normal unsaved-change guard.                                                                                                                                                                                     |
| Back after a mutation redirect | After Create client or Create invoice succeeds, replace the form route with the created resource route so Back returns to the prior list rather than resubmitting the old form. After Send, remain on Invoice detail; Back returns to the invoice list and never repeats Send.                                                                     |

### B.5 Sign-in landing

| Situation                                       | Lands on                                                                                                                                                                                                                                                        |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sign-in with no prior intent                    | `/` (authenticated app entry with operational alerts); do not land on `/dashboard` because the financial dashboard is V1.1.                                                                                                                                     |
| Sign-in after being redirected from a deep link | Return to the original path and query carried in `?next=` only after validating it as a same-origin relative path beginning with one `/`; reject absolute URLs, `//` network-path references, backslashes, and encoded external schemes, then fall back to `/`. |
| Sign-up completion                              | n/a: self-service sign-up does not exist; the static `/sign-up` notice links to `/sign-in`, and the first owner must be provisioned through the approved secure deployment process (Finding #1).                                                                |
| Session expired mid-form                        | Redirect to `/sign-in?next=<encoded current relative route and query>`; after login re-fetch the saved resource. Unsaved invoice/client edits are not guaranteed to survive a full reload and are not persisted in browser storage.                             |

### B.6 Access check

| Route / screen                                                                    | Access (public / session / role:name)   | Shows user data?                                                                                                        |
| --------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `/` - App entry / session restoration (#1)                                        | session                                 | Yes - operational alerts and owner app state.                                                                           |
| `/sign-in` - Sign in (#2)                                                         | public                                  | No.                                                                                                                     |
| `/sign-up` - Sign up notice (#3)                                                  | public                                  | No.                                                                                                                     |
| `/forgot-password` - Forgot password (#4)                                         | public                                  | No.                                                                                                                     |
| `/reset-password?token=...` - Reset password (#5)                                 | public                                  | No; token is a temporary credential and must not be logged.                                                             |
| Header action - Sign out (#6)                                                     | session                                 | No separate data view; it revokes the current session.                                                                  |
| `/clients` - Clients list (#7)                                                    | session                                 | Yes - private client records.                                                                                           |
| `/clients/new` - Create client (#8)                                               | session                                 | No existing private data initially; submits a private client record.                                                    |
| `/clients/[clientId]` - Client detail / edit (#9)                                 | session                                 | Yes - private client/contact data.                                                                                      |
| `/clients/[clientId]/invoices` - Client invoices and balance (#10)                | session                                 | Yes - invoices and financial balance.                                                                                   |
| `/invoices` - Invoice list (#11)                                                  | session                                 | Yes - invoice and payment-state data.                                                                                   |
| `/invoices/new` - Create invoice draft (#12)                                      | session                                 | Yes - active-client selector and private invoice form context.                                                          |
| `/invoices/[invoiceId]` - Invoice detail (#13)                                    | session                                 | Yes - invoice, payment, delivery, and balance data.                                                                     |
| `/invoices/[invoiceId]/edit` - Edit draft invoice (#14)                           | session                                 | Yes - private invoice data.                                                                                             |
| Modal on `/invoices/new` or `/invoices/[invoiceId]/edit` - Line-item editor (#15) | session                                 | Yes - draft invoice line data.                                                                                          |
| Modal on `/invoices/[invoiceId]` - Send confirmation (#16)                        | session                                 | Yes - invoice/client/amount data.                                                                                       |
| Modal on `/invoices/[invoiceId]` - Resend invoice (#17)                           | session                                 | Yes - invoice delivery context.                                                                                         |
| Modal on `/invoices/[invoiceId]` - Void confirmation (#18)                        | session                                 | Yes - invoice/payment state.                                                                                            |
| `?tab=payments` on `/invoices/[invoiceId]` - Payments panel (#19)                 | session                                 | Yes - payment entries and balance.                                                                                      |
| Modal on `?tab=payments` - Reverse payment (#20)                                  | session                                 | Yes - payment record and amount.                                                                                        |
| `?tab=activity` on `/invoices/[invoiceId]` - Reminder/email activity (#21)        | session                                 | Yes - reminder and email attempt records.                                                                               |
| `GET /api/v1/invoices/{invoiceId}/pdf?accessToken=...` - Invoice PDF (#22)        | public (one-time bearer token required) | Yes - invoice PDF, but only for a valid, unexpired, unused bearer token; no credential-free public access is permitted. |
| `/settings/studio` - Studio settings (#23)                                        | session                                 | Yes - private studio and email configuration.                                                                           |
| `/operational-alerts` - Operational alerts list (#24)                             | session                                 | Yes - failed email/job alerts.                                                                                          |
| `/operational-alerts/[alertId]` - Operational alert detail (#25)                  | session                                 | Yes - private alert details.                                                                                            |
| `/dashboard` - Financial dashboard (#26, V1.1)                                    | session                                 | Yes - private financial summaries (route hidden/deferred in V1).                                                        |
| `/invoices/[invoiceId]/history` - Invoice event history (#27, V1.1)               | session                                 | Yes - private invoice event history (route hidden/deferred in V1).                                                      |
| `/clients/[clientId]/reminders` - Client reminder controls (#28, V1.1)            | session                                 | Yes - private reminder pause state (route hidden/deferred in V1).                                                       |
| `/settings/reminder-templates` - Reminder templates (#29, V1.1)                   | session                                 | Yes - private message templates (route hidden/deferred in V1).                                                          |
| `/retainers` - Retainer list (#30, V1.1)                                          | session                                 | Yes - private retainer definitions (route hidden/deferred in V1).                                                       |
| `/retainers/new` - Create retainer (#31, V1.1)                                    | session                                 | Yes - active-client selector and private retainer form (route hidden/deferred in V1).                                   |
| `/retainers/[retainerId]` - Retainer detail / edit / billing (#32, V1.1)          | session                                 | Yes - private retainer and billing records (route hidden/deferred in V1).                                               |
| `not-found.tsx` - Not found (#33)                                                 | all                                     | No.                                                                                                                     |
| `/unauthorized` - Unauthorized (#34)                                              | all                                     | No.                                                                                                                     |
| `error.tsx` - Global error (#35)                                                  | all                                     | No; never render internal stack traces.                                                                                 |

**Public-data check:** no route exposes owner/client/invoice data without a credential. The PDF endpoint is classified as public only with respect to the owner session; it still requires the contract's one-time bearer credential, so it is not anonymously accessible. This preserves the approved client-recipient PDF workflow.

### B.7 The paste test

URL: `/invoices?page=2&pageSize=25&clientId=<replace-with-an-existing-client-UUID>&lifecycle=sent&paymentState=partially_paid&overdue=true&fromIssueDate=2026-11-01&toIssueDate=2026-12-15`

Result: the URL design carries every supported invoice-list filter and the pagination state declared by `GET /invoices`. Before submission, replace the client placeholder with a real client UUID and paste the URL into a second browser signed into the same owner account; confirm that the same filters and page are restored. The returned rows may differ if invoice data changes, but the query state must be identical. A colleague without the single owner session is redirected to Sign in; this is expected because the product has no second user account, and session cookies/credentials must not be shared. There is no sort parameter in the contract, so no sort state is omitted from this URL.

---

## Contract Findings Log, continued

Step 1's Findings Log ended at #10. The two entries below are new findings exposed by the secondary-state and routing review; earlier findings #1-10 remain open with their existing numbers/statuses.

| #   | Screen or endpoint             | What is missing or wrong in the contract / screen mapping                                                                                                                                                                                                                                               | Proposed change                                                                                                                                                                                          | Status (mentor) |
| --- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| 11  | Create client, `POST /clients` | Step 1's secondary-flow analysis notes that a 500/network timeout may occur after a client record has been committed, but the create operation has no idempotency key or request identifier. A blind retry could create a duplicate client.                                                             | Add an idempotency key/request ID with a unique constraint, or document a backend deduplication rule. Until resolved, keep the form values and check `GET /clients` before retrying an ambiguous create. | pending         |
| 12  | Create retainer (#31, V1.1)    | Step 1's screen inventory lists only `POST /retainers`, but the create form must select an existing client and the request references a client; the screen mapping does not include the existing `GET /clients` dependency. This is a screen-to-endpoint mapping omission, not a missing API operation. | Add the already-approved `GET /clients` to Screen #31's endpoint list for the active-client selector; do not create a new endpoint. Keep the screen deferred until V1.1.                                 | pending         |

**Notes:** I cross-checked the complete Step 1 screen table and its findings #1-10 against the approved OpenAPI 1.1.0 endpoint/error matrix and the Step 1 endpoint audit. The A.4 grid contains every unique operation consumed by a primary-flow screen, including the V1.1 invoice-events operation listed on Screen #13. Endpoint responses use 400, 401, 404, 409, 422, 429, and 500 only where each operation declares them; there is no 403 in this single-owner contract. The public PDF route remains protected by the one-time bearer token. V1.1 screens and existing open findings are carried forward rather than silently converted into V1 requirements.

---

## Submission checklist

- [x] Every screen from Step 1 Part B has a block in Part A, same names, same order within the primary, secondary, and static groups
- [x] Every primary-flow screen has all 15 rows with a one-line decision each
- [x] Every secondary screen has Loading, Empty, Error, Success, plus Unsaved changes and Destructive confirm where a form or delete exists
- [x] Every "n/a" has a reason in the same cell
- [x] A.4 has no empty cells: each cell is handled or says why the code is not declared for that endpoint
- [x] Both empty states are distinct for every filterable list; A.2 states distinguish never-had-data from filtered-to-zero in the same Empty decision
- [x] A.5 collects every V1.1/deferred/not-supported decision recorded above
- [x] A.6 route count is calculated from every non-`n/a` A.1/A.2 row plus the three static screens
- [x] B.1 route tree has route groups, layouts, and a comment per route naming the Step 1 screen
- [x] B.2 assigns auth, navigation, global error, and offline/global banners to an owning layout
- [x] B.3 states URL vs component state for every list/panel with query state; unsupported filters/sorts are not invented
- [x] B.4 specifies Back behavior for modal, multi-step form, and post-mutation navigation
- [x] B.5 sign-in landing covers a validated same-origin `?next=` deep-link return path
- [x] B.6 lists every Step 1 route/action with access level and explains the bearer-token PDF exception
- [ ] B.7 live paste test completed with a real client UUID and the same authorized owner session (the URL shape and expected result are documented above)
- [x] Contract Findings Log continues Step 1 numbering at #11 and includes the new gaps exposed by the matrix
- [x] No shadcn, drawings, wireframes, Figma links, color specifications, or implementation code appears in this file
- [x] File is at `/docs/frontend-planning-step-2.md` in the project repo and committed (tick only after copying it into the repository and committing it)

---

## Mentor review (do not fill)

| Result   | pass / conditional pass / redo |
| -------- | ------------------------------ |
| Reviewer |                                |
| Date     |                                |
| Notes    |                                |
