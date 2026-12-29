import { prisma } from "@/lib/db";
import { reminderStageFromApi, reminderStageToApi } from "@/lib/invoices/enums";
import { ConflictError, NotFoundError } from "@/types/errors";

export class ReminderSettingsService {
  static async get(clientId: string) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) throw new NotFoundError("Client not found");
    const settings = await prisma.clientReminderSetting.upsert({
      where: { clientId },
      create: { clientId, isPaused: false },
      update: {},
    });
    return {
      clientId,
      isPaused: settings.isPaused,
      updatedAt: settings.updatedAt.toISOString(),
    };
  }

  static async update(clientId: string, isPaused: boolean, ownerUserId: number) {
    await this.get(clientId);
    if (isPaused) {
      await this.openPause(clientId, ownerUserId).catch((error) => {
        if (!(error instanceof ConflictError)) throw error;
      });
    } else {
      const open = await prisma.clientReminderPausePeriod.findFirst({
        where: { clientId, resumedAt: null },
      });
      if (open) {
        await this.resumePause(clientId, open.id, ownerUserId);
      }
    }
    const settings = await prisma.clientReminderSetting.update({
      where: { clientId },
      data: { isPaused },
    });
    return {
      clientId,
      isPaused: settings.isPaused,
      updatedAt: settings.updatedAt.toISOString(),
    };
  }

  static async openPause(clientId: string, ownerUserId: number) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client) throw new NotFoundError("Client not found");
    try {
      const pause = await prisma.clientReminderPausePeriod.create({
        data: {
          clientId,
          pausedAt: new Date(),
          pausedByUserId: ownerUserId,
        },
      });
      await prisma.clientReminderSetting.upsert({
        where: { clientId },
        create: { clientId, isPaused: true },
        update: { isPaused: true },
      });
      return {
        id: pause.id,
        pausedAt: pause.pausedAt.toISOString(),
        resumedAt: null,
      };
    } catch {
      throw new ConflictError("An open reminder pause already exists", "PAUSE_ALREADY_OPEN");
    }
  }

  static async resumePause(
    clientId: string,
    pauseId: string,
    ownerUserId: number,
  ) {
    const pause = await prisma.clientReminderPausePeriod.findUnique({
      where: { id: pauseId },
    });
    if (!pause || pause.clientId !== clientId) {
      throw new NotFoundError("Pause period not found");
    }
    if (pause.resumedAt) {
      throw new ConflictError("Pause period is already resumed", "PAUSE_ALREADY_RESUMED");
    }
    const updated = await prisma.clientReminderPausePeriod.update({
      where: { id: pauseId },
      data: { resumedAt: new Date(), resumedByUserId: ownerUserId },
    });
    await prisma.clientReminderSetting.updateMany({
      where: { clientId },
      data: { isPaused: false },
    });
    return {
      id: updated.id,
      pausedAt: updated.pausedAt.toISOString(),
      resumedAt: updated.resumedAt?.toISOString() ?? null,
    };
  }

  static async listTemplates() {
    const templates = await prisma.reminderTemplate.findMany({
      orderBy: { stage: "asc" },
    });
    return templates.map((template) => ({
      stage: reminderStageToApi(template.stage),
      subjectTemplate: template.subjectTemplate,
      bodyTemplate: template.bodyTemplate,
      updatedAt: template.updatedAt.toISOString(),
    }));
  }

  static async updateTemplate(
    stageRaw: string,
    input: { subjectTemplate: string; bodyTemplate: string },
    ownerUserId: number,
  ) {
    const stage = reminderStageFromApi(stageRaw);
    if (!stage) throw new NotFoundError("Reminder template not found");
    const template = await prisma.reminderTemplate.update({
      where: { stage },
      data: {
        subjectTemplate: input.subjectTemplate,
        bodyTemplate: input.bodyTemplate,
        updatedByUserId: ownerUserId,
      },
    });
    return {
      stage: reminderStageToApi(template.stage),
      subjectTemplate: template.subjectTemplate,
      bodyTemplate: template.bodyTemplate,
      updatedAt: template.updatedAt.toISOString(),
    };
  }
}
