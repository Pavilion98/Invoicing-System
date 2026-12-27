export type OperationalAlertSource = {
  id: string;
  emailAttemptId: string | null;
  jobRunId: string | null;
  status: string;
  message: string;
  createdAt: Date;
  dismissedAt: Date | null;
  resolvedAt: Date | null;
  emailAttempt?: { invoiceId: string } | null;
};

export type OperationalAlertResponse = {
  id: string;
  emailAttemptId: string | null;
  invoiceId: string | null;
  jobRunId: string | null;
  status: string;
  message: string;
  createdAt: string;
  dismissedAt: string | null;
  resolvedAt: string | null;
};

export function mapOperationalAlert(
  alert: OperationalAlertSource,
): OperationalAlertResponse {
  return {
    id: alert.id,
    emailAttemptId: alert.emailAttemptId,
    invoiceId: alert.emailAttemptId ? (alert.emailAttempt?.invoiceId ?? null) : null,
    jobRunId: alert.jobRunId,
    status: alert.status,
    message: alert.message,
    createdAt: alert.createdAt.toISOString(),
    dismissedAt: alert.dismissedAt ? alert.dismissedAt.toISOString() : null,
    resolvedAt: alert.resolvedAt ? alert.resolvedAt.toISOString() : null,
  };
}
