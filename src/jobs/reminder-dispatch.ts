import { prisma } from "@/lib/db";
import { processEmailAttempt } from "@/services/invoice-service";

export async function runReminderDispatch(now = new Date()) {
  const job = await prisma.jobRun.create({
    data: {
      jobName: "invoice-reminders",
      scheduledFor: now,
      status: "running",
    },
  });

  let processed = 0;
  try {
    const due = await prisma.reminderDelivery.findMany({
      where: {
        status: "pending",
        scheduledFor: { lte: now },
      },
      include: {
        invoice: {
          include: {
            client: { include: { reminderSettings: true } },
            payments: { include: { reversal: true } },
          },
        },
      },
    });

    for (const reminder of due) {
      const claimed = await prisma.reminderDelivery.updateMany({
        where: { id: reminder.id, status: "pending" },
        data: { status: "processing" },
      });
      if (claimed.count !== 1) {
        continue;
      }

      const invoice = reminder.invoice;
      const netPaid = invoice.payments
        .filter((payment) => !payment.reversal)
        .reduce((sum, payment) => sum + payment.amountCents, 0n);
      const paused = invoice.client.reminderSettings?.isPaused === true;

      if (invoice.lifecycle !== "sent" || netPaid >= invoice.totalCents) {
        await prisma.reminderDelivery.update({
          where: { id: reminder.id },
          data: {
            status: "cancelled",
            cancelledAt: new Date(),
          },
        });
        processed += 1;
        continue;
      }

      if (paused) {
        await prisma.reminderDelivery.update({
          where: { id: reminder.id },
          data: {
            status: "skipped",
            skippedAt: new Date(),
            skipReason: "Client reminders are paused",
          },
        });
        await prisma.invoiceEvent.create({
          data: {
            invoiceId: invoice.id,
            eventType: "reminderSkipped",
            details: { reason: "paused" },
          },
        });
        processed += 1;
        continue;
      }

      const attempt = await prisma.emailAttempt.create({
        data: {
          invoiceId: invoice.id,
          reminderDeliveryId: reminder.id,
          purpose: "reminder",
          recipientEmail: invoice.sentToEmail ?? invoice.client.email,
          subject: `Reminder for invoice ${invoice.invoiceNumber}`,
          body: `This is a reminder for invoice ${invoice.invoiceNumber}.`,
          attachmentStorageKey: invoice.sentPdfStorageKey,
          status: "queued",
        },
      });
      const result = await processEmailAttempt(attempt.id);
      await prisma.reminderDelivery.update({
        where: { id: reminder.id },
        data:
          result?.status === "accepted"
            ? { status: "sent", sentAt: new Date() }
            : { status: "failed" },
      });
      if (result?.status === "accepted") {
        await prisma.invoiceEvent.create({
          data: {
            invoiceId: invoice.id,
            emailAttemptId: attempt.id,
            eventType: "reminderSent",
          },
        });
      }
      processed += 1;
    }

    await prisma.jobRun.update({
      where: { id: job.id },
      data: {
        status: "succeeded",
        finishedAt: new Date(),
        processedCount: processed,
      },
    });
  } catch (error) {
    await prisma.jobRun.update({
      where: { id: job.id },
      data: {
        status: "failed",
        finishedAt: new Date(),
        processedCount: processed,
        errorSummary: error instanceof Error ? error.message : "Reminder job failed",
      },
    });
    await prisma.operationalAlert.create({
      data: {
        jobRunId: job.id,
        status: "open",
        message: "Invoice reminder job failed",
      },
    });
    throw error;
  }
}
