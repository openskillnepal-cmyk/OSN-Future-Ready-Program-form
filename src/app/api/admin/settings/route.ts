import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { adminSettingsUpdateSchema } from "@/lib/validation/admin";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET() {
  const auth = await requireAdmin("applications:read");
  if (auth.errorResponse) return auth.errorResponse;

  const prisma = getPrisma();
  const programme = await prisma.programme.findFirst({
    where: { isActive: true },
    include: { settings: true },
  });

  if (!programme || !programme.settings) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json(programme.settings);
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin("settings:manage", req);
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = adminSettingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const programme = await prisma.programme.findFirst({
    where: { isActive: true },
    include: { settings: true },
  });

  if (!programme || !programme.settings) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const enPayload: Record<string, unknown> = {
    ...parsed.data.contentEnJson,
  };
  if (parsed.data.trainingSchedule !== undefined) {
    enPayload.trainingSchedule = parsed.data.trainingSchedule;
  }

  const updated = await prisma.$transaction(async (tx) => {
    const settings = await tx.programmeSettings.update({
      where: { id: programme.settings!.id },
      data: {
        registrationOpen: parsed.data.registrationOpen,
        ...(parsed.data.registrationStart !== undefined
          ? {
              registrationStart: parsed.data.registrationStart
                ? new Date(parsed.data.registrationStart)
                : null,
            }
          : {}),
        ...(parsed.data.registrationEnd !== undefined
          ? {
              registrationEnd: parsed.data.registrationEnd
                ? new Date(parsed.data.registrationEnd)
                : null,
            }
          : {}),
        contactEmail: parsed.data.contactEmail,
        contactPhone: parsed.data.contactPhone,
        contentEnJson: enPayload as Prisma.InputJsonValue,
        contentNeJson: parsed.data.contentNeJson as Prisma.InputJsonValue,
      },
    });

    await recordAuditLog(tx, {
      adminId: auth.admin.id,
      action: "PROGRAMME_SETTINGS_UPDATED",
      entityType: "ProgrammeSettings",
      entityId: settings.id,
      metadata: { registrationOpen: settings.registrationOpen },
    });

    return settings;
  });

  return NextResponse.json(updated);
}
