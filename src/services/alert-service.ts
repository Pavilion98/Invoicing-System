import { prisma } from "@/lib/db";
import { mapOperationalAlert } from "@/lib/alerts/map-operational-alert";
import { ConflictError, NotFoundError } from "@/types/errors";

export class AlertService {
  static async list(input: {
    status: "open" | "dismissed" | "resolved";
    page: number;
    pageSize: number;
  }) {
    const where = { status: input.status };
    const [alerts, total] = await Promise.all([
      prisma.operationalAlert.findMany({
        where,
        include: { emailAttempt: { select: { invoiceId: true } } },
        orderBy: { createdAt: "desc" },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
      }),
      prisma.operationalAlert.count({ where }),
    ]);
    return {
      data: alerts.map((alert) => mapOperationalAlert(alert)),
      total,
    };
  }

  static async get(id: string) {
    const alert = await prisma.operationalAlert.findUnique({
      where: { id },
      include: { emailAttempt: { select: { invoiceId: true } } },
    });
    if (!alert) throw new NotFoundError("Alert not found");
    return mapOperationalAlert(alert);
  }

  static async dismiss(id: string, ownerUserId: number) {
    const alert = await prisma.operationalAlert.findUnique({ where: { id } });
    if (!alert) throw new NotFoundError("Alert not found");
    if (alert.status !== "open") {
      throw new ConflictError("Alert is not open", "ALERT_NOT_OPEN");
    }
    const updated = await prisma.operationalAlert.update({
      where: { id },
      data: {
        status: "dismissed",
        dismissedAt: new Date(),
        dismissedByUserId: ownerUserId,
      },
      include: { emailAttempt: { select: { invoiceId: true } } },
    });
    return mapOperationalAlert(updated);
  }
}
