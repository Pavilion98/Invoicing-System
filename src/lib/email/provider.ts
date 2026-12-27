export type EmailSendInput = {
  to: string;
  subject: string;
  text: string;
  fromName?: string | null;
  fromEmail?: string | null;
  replyTo?: string | null;
  attachment?: {
    filename: string;
    contentType: string;
    bytes: Buffer;
  };
};

export type EmailSendResult =
  | { outcome: "accepted"; providerName: string; providerMessageId: string }
  | { outcome: "failed"; providerName: string; code: string; message: string }
  | { outcome: "unknown"; providerName: string; code: string; message: string };

export interface EmailProvider {
  send(input: EmailSendInput): Promise<EmailSendResult>;
}

class UnconfiguredEmailProvider implements EmailProvider {
  async send(): Promise<EmailSendResult> {
    return {
      outcome: "failed",
      providerName: "unconfigured",
      code: "EMAIL_NOT_CONFIGURED",
      message: "Email provider is not configured",
    };
  }
}

class SmtpEmailProvider implements EmailProvider {
  async send(input: EmailSendInput): Promise<EmailSendResult> {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT ?? "587");
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    const fromEmail =
      input.fromEmail ?? process.env.SMTP_FROM_EMAIL ?? user ?? "";

    if (!host || !fromEmail) {
      return {
        outcome: "failed",
        providerName: "smtp",
        code: "EMAIL_NOT_CONFIGURED",
        message: "SMTP_HOST and a sender email are required",
      };
    }

    try {
      const nodemailer = await import("nodemailer");
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: user && pass ? { user, pass } : undefined,
      });

      const info = await transporter.sendMail({
        from: input.fromName ? `${input.fromName} <${fromEmail}>` : fromEmail,
        to: input.to,
        replyTo: input.replyTo ?? undefined,
        subject: input.subject,
        text: input.text,
        attachments: input.attachment
          ? [
              {
                filename: input.attachment.filename,
                content: input.attachment.bytes,
                contentType: input.attachment.contentType,
              },
            ]
          : undefined,
      });

      if (!info.messageId) {
        return {
          outcome: "unknown",
          providerName: "smtp",
          code: "PROVIDER_OUTCOME_UNKNOWN",
          message: "SMTP accepted the message without a message id",
        };
      }

      return {
        outcome: "accepted",
        providerName: "smtp",
        providerMessageId: info.messageId,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "SMTP send failed";
      return {
        outcome: "failed",
        providerName: "smtp",
        code: "SMTP_SEND_FAILED",
        message,
      };
    }
  }
}

let overrideProvider: EmailProvider | null = null;

export function setEmailProviderForTests(provider: EmailProvider | null) {
  overrideProvider = provider;
}

export function getEmailProvider(): EmailProvider {
  if (overrideProvider) {
    return overrideProvider;
  }
  if (process.env.SMTP_HOST) {
    return new SmtpEmailProvider();
  }
  return new UnconfiguredEmailProvider();
}
