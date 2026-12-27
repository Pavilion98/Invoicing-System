import { prisma } from "@/lib/db";
import { storePrivateFile } from "@/lib/storage/files";
import {
  NotFoundError,
  PayloadTooLargeError,
  UnprocessableError,
  UnsupportedMediaTypeError,
} from "@/types/errors";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

function serializeSettings(settings: {
  studioName: string;
  studioAddress: string | null;
  studioPhone: string | null;
  studioEmail: string | null;
  vatNumber: string | null;
  logoStorageKey: string | null;
  logoContentType: string | null;
  logoSizeBytes: number | null;
  paymentInstructions: string | null;
  senderName: string | null;
  senderEmail: string | null;
  replyToEmail: string | null;
  timezone: string;
  updatedAt: Date;
}) {
  return {
    studioName: settings.studioName,
    studioAddress: settings.studioAddress,
    studioPhone: settings.studioPhone,
    studioEmail: settings.studioEmail,
    vatNumber: settings.vatNumber,
    logo:
      settings.logoStorageKey &&
      settings.logoContentType &&
      settings.logoSizeBytes !== null
        ? {
            contentType: settings.logoContentType,
            sizeBytes: settings.logoSizeBytes,
            uploadedAt: settings.updatedAt.toISOString(),
          }
        : null,
    paymentInstructions: settings.paymentInstructions,
    senderName: settings.senderName,
    senderEmail: settings.senderEmail,
    replyToEmail: settings.replyToEmail,
    timezone: settings.timezone,
    updatedAt: settings.updatedAt.toISOString(),
  };
}

export class SettingsService {
  static async getStudioSettings() {
    const settings = await prisma.studioSetting.findUnique({ where: { id: 1 } });
    if (!settings) {
      throw new NotFoundError("Studio settings not found");
    }
    return serializeSettings(settings);
  }

  static async updateStudioSettings(
    input: Record<string, string | null | undefined>,
    ownerUserId: number,
  ) {
    const settings = await prisma.studioSetting.update({
      where: { id: 1 },
      data: {
        ...input,
        updatedByUserId: ownerUserId,
      },
    });
    return serializeSettings(settings);
  }

  static async uploadLogo(file: File, ownerUserId: number) {
    const contentType = file.type;
    if (contentType !== "image/png" && contentType !== "image/jpeg") {
      throw new UnsupportedMediaTypeError("Logo must be PNG or JPEG");
    }
    if (file.size > MAX_LOGO_BYTES) {
      throw new PayloadTooLargeError("Logo exceeds the 2 MB limit");
    }
    if (file.size <= 0) {
      throw new UnprocessableError("Validation failed", "VALIDATION_ERROR", [
        { field: "file", issue: "Logo file is required" },
      ]);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const extension = contentType === "image/png" ? "png" : "jpg";
    const stored = await storePrivateFile(
      `logos/studio-logo.${extension}`,
      bytes,
    );

    const settings = await prisma.studioSetting.update({
      where: { id: 1 },
      data: {
        logoStorageKey: stored.key,
        logoContentType: contentType,
        logoSizeBytes: stored.sizeBytes,
        updatedByUserId: ownerUserId,
      },
    });
    return serializeSettings(settings);
  }
}
