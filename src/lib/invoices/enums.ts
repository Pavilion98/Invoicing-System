export function paymentMethodToApi(
  method: "bankTransfer" | "cash" | "other",
): "bank_transfer" | "cash" | "other" {
  return method === "bankTransfer" ? "bank_transfer" : method;
}

export function paymentMethodFromApi(
  method: "bank_transfer" | "cash" | "other",
): "bankTransfer" | "cash" | "other" {
  return method === "bank_transfer" ? "bankTransfer" : method;
}

export function reminderStageToApi(
  stage:
    | "beforeDue3Days"
    | "dueDate"
    | "afterDue7Days"
    | "afterDue14Days",
) {
  switch (stage) {
    case "beforeDue3Days":
      return "before_due_3_days";
    case "dueDate":
      return "due_date";
    case "afterDue7Days":
      return "after_due_7_days";
    case "afterDue14Days":
      return "after_due_14_days";
  }
}

export function reminderStageFromApi(stage: string) {
  switch (stage) {
    case "before_due_3_days":
      return "beforeDue3Days" as const;
    case "due_date":
      return "dueDate" as const;
    case "after_due_7_days":
      return "afterDue7Days" as const;
    case "after_due_14_days":
      return "afterDue14Days" as const;
    default:
      return null;
  }
}

export function emailPurposeToApi(
  purpose: "invoiceInitial" | "invoiceResend" | "reminder",
) {
  switch (purpose) {
    case "invoiceInitial":
      return "invoice_initial";
    case "invoiceResend":
      return "invoice_resend";
    case "reminder":
      return "reminder";
  }
}

export function invoiceEventToApi(eventType: string) {
  return eventType.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}
