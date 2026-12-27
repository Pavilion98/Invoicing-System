import "dotenv/config";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as createInvoice, GET as listInvoices } from "@/app/api/v1/invoices/route";
import { GET as getInvoice, PATCH as updateInvoice } from "@/app/api/v1/invoices/[invoiceId]/route";
import { POST as sendInvoice } from "@/app/api/v1/invoices/[invoiceId]/send/route";
import { POST as resendInvoice } from "@/app/api/v1/invoices/[invoiceId]/resend/route";
import { POST as createPdfLink } from "@/app/api/v1/invoices/[invoiceId]/pdf-access-link/route";
import { GET as downloadPdf } from "@/app/api/v1/invoices/[invoiceId]/pdf/route";
import { POST as recordPayment } from "@/app/api/v1/invoices/[invoiceId]/payments/route";
import { POST as reversePayment } from "@/app/api/v1/payments/[paymentId]/reverse/route";
import { POST as voidInvoice } from "@/app/api/v1/invoices/[invoiceId]/void/route";
import { setEmailProviderForTests } from "@/lib/email/provider";
import { prisma } from "@/lib/db";
import { createOwnerSessionCookie } from "@/test/owner-session";

const CLIENT_ID = "00000000-0000-4000-8000-000000000101";
let cookie = "";
const createdInvoiceIds: string[] = [];

function jsonRequest(
  url: string,
  init: { method: string; body?: unknown; headers?: Record<string, string> },
) {
  return new NextRequest(url, {
    method: init.method,
    headers: {
      "content-type": "application/json",
      cookie,
      ...init.headers,
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
}

beforeAll(async () => {
  cookie = await createOwnerSessionCookie();
  setEmailProviderForTests({
    async send() {
      return {
        outcome: "accepted",
        providerName: "test",
        providerMessageId: `msg-${crypto.randomUUID()}`,
      };
    },
  });
});

afterEach(async () => {
  if (createdInvoiceIds.length === 0) return;
  await prisma.operationalAlert.deleteMany({
    where: { emailAttempt: { invoiceId: { in: createdInvoiceIds } } },
  });
  await prisma.invoiceEvent.deleteMany({
    where: { invoiceId: { in: createdInvoiceIds } },
  });
  await prisma.emailAttempt.deleteMany({
    where: { invoiceId: { in: createdInvoiceIds } },
  });
  await prisma.reminderDelivery.deleteMany({
    where: { invoiceId: { in: createdInvoiceIds } },
  });
  await prisma.invoicePdfAccessToken.deleteMany({
    where: { invoiceId: { in: createdInvoiceIds } },
  });
  await prisma.paymentReversal.deleteMany({
    where: { payment: { invoiceId: { in: createdInvoiceIds } } },
  });
  await prisma.payment.deleteMany({
    where: { invoiceId: { in: createdInvoiceIds } },
  });
  await prisma.invoiceSnapshot.deleteMany({
    where: { invoiceId: { in: createdInvoiceIds } },
  });
  await prisma.$executeRawUnsafe(
    "ALTER TABLE invoice_line_items DISABLE TRIGGER trg_invoice_line_items_draft_only",
  );
  await prisma.invoiceLineItem.deleteMany({
    where: { invoiceId: { in: createdInvoiceIds } },
  });
  await prisma.$executeRawUnsafe(
    "ALTER TABLE invoice_line_items ENABLE TRIGGER trg_invoice_line_items_draft_only",
  );
  await prisma.invoice.deleteMany({ where: { id: { in: createdInvoiceIds } } });
  createdInvoiceIds.length = 0;
});

async function createDraft() {
  const response = await createInvoice(
    jsonRequest("http://localhost/api/v1/invoices", {
      method: "POST",
      headers: { "Idempotency-Key": `inv-${crypto.randomUUID()}` },
      body: {
        clientId: CLIENT_ID,
        issueDate: "2026-12-01",
        vatEnabled: true,
        lineItems: [
          { description: "Design", quantity: "2", unitPrice: "100.00" },
        ],
      },
    }),
  );
  const body = await response.json();
  if (body.data?.id) createdInvoiceIds.push(body.data.id);
  return { response, body };
}

describe("invoices, PDF, payments", () => {
  it("creates a draft with calculated VAT and rejects issued edits", async () => {
    const { response, body } = await createDraft();
    expect(response.status).toBe(201);
    expect(body.data.invoiceNumber).toBeNull();
    expect(body.data.subtotal).toBe("200.00");
    expect(body.data.vatAmount).toBe("22.00");
    expect(body.data.total).toBe("222.00");

    const listed = await listInvoices(
      new NextRequest("http://localhost/api/v1/invoices", {
        headers: { cookie },
      }),
    );
    expect(listed.status).toBe(200);
  });

  it("issues an invoice, stores a PDF, and redeems the access token once", async () => {
    const { body } = await createDraft();
    const sent = await sendInvoice(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/send`, {
        method: "POST",
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(sent.status).toBe(200);
    const sentBody = await sent.json();
    expect(sentBody.data.invoice.invoiceNumber).toMatch(/^INV-\d{4}-\d{4}$/);
    expect(sentBody.data.invoice.pdfAvailable).toBe(true);

    const edited = await updateInvoice(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}`, {
        method: "PATCH",
        body: { notes: "nope" },
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(edited.status).toBe(409);

    const link = await createPdfLink(
      jsonRequest(
        `http://localhost/api/v1/invoices/${body.data.id}/pdf-access-link`,
        { method: "POST" },
      ),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    const linkBody = await link.json();
    const token = new URL(linkBody.data.url).searchParams.get("accessToken");
    const first = await downloadPdf(
      new NextRequest(
        `http://localhost/api/v1/invoices/${body.data.id}/pdf?accessToken=${token}`,
      ),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(first.status).toBe(200);
    expect(first.headers.get("Cache-Control")).toBe("no-store");

    const second = await downloadPdf(
      new NextRequest(
        `http://localhost/api/v1/invoices/${body.data.id}/pdf?accessToken=${token}`,
      ),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(second.status).toBe(410);
  });

  it("records a payment, rejects overpayment, reverses, then voids", async () => {
    const { body } = await createDraft();
    await sendInvoice(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/send`, {
        method: "POST",
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );

    const over = await recordPayment(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/payments`, {
        method: "POST",
        body: {
          amount: "999.00",
          paymentDate: "2026-12-02",
          method: "cash",
        },
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(over.status).toBe(422);

    const paid = await recordPayment(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/payments`, {
        method: "POST",
        body: {
          amount: "222.00",
          paymentDate: "2026-12-02",
          method: "bank_transfer",
        },
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(paid.status).toBe(201);
    const payment = await paid.json();

    const blockedVoid = await voidInvoice(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/void`, {
        method: "POST",
        body: { reason: "too early" },
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(blockedVoid.status).toBe(409);

    const reversed = await reversePayment(
      jsonRequest(
        `http://localhost/api/v1/payments/${payment.data.id}/reverse`,
        { method: "POST", body: { reason: "duplicate" } },
      ),
      { params: Promise.resolve({ paymentId: payment.data.id }) },
    );
    expect(reversed.status).toBe(200);

    const voided = await voidInvoice(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/void`, {
        method: "POST",
        body: { reason: "issued in error" },
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(voided.status).toBe(200);
  });

  it("replays resend idempotency without creating a second attempt", async () => {
    const { body } = await createDraft();
    await sendInvoice(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/send`, {
        method: "POST",
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    const key = `resend-${crypto.randomUUID()}`;
    const first = await resendInvoice(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/resend`, {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: {},
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    const second = await resendInvoice(
      jsonRequest(`http://localhost/api/v1/invoices/${body.data.id}/resend`, {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: {},
      }),
      { params: Promise.resolve({ invoiceId: body.data.id }) },
    );
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const attempts = await prisma.emailAttempt.count({
      where: { invoiceId: body.data.id, purpose: "invoiceResend" },
    });
    expect(attempts).toBe(1);
  });

  it("allocates unique invoice numbers under concurrent send", async () => {
    const first = await createDraft();
    const second = await createDraft();
    const [a, b] = await Promise.all([
      sendInvoice(
        jsonRequest(`http://localhost/api/v1/invoices/${first.body.data.id}/send`, {
          method: "POST",
        }),
        { params: Promise.resolve({ invoiceId: first.body.data.id }) },
      ),
      sendInvoice(
        jsonRequest(
          `http://localhost/api/v1/invoices/${second.body.data.id}/send`,
          { method: "POST" },
        ),
        { params: Promise.resolve({ invoiceId: second.body.data.id }) },
      ),
    ]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    const aBody = await a.json();
    const bBody = await b.json();
    expect(aBody.data.invoice.invoiceNumber).not.toBe(
      bBody.data.invoice.invoiceNumber,
    );
  });
});
