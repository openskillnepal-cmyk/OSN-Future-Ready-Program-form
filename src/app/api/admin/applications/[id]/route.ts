import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { adminStatusUpdateSchema } from "@/lib/validation/admin";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("applications:read");
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await params;
  const prisma = getPrisma();

  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      applicant: true,
      ward: true,
      programme: {
        include: { settings: true },
      },
      evaluations: {
        include: {
          evaluatorAdmin: { select: { fullName: true, email: true } },
        },
        orderBy: { updatedAt: "desc" },
      },
      selectionDecision: {
        include: {
          decidedByAdmin: { select: { fullName: true, email: true } },
        },
      },
      statusHistory: {
        include: {
          changedByAdmin: { select: { fullName: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!application) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json(application);
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("applications:write", req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = adminStatusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const existing = await prisma.application.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const app = await tx.application.update({
      where: { id },
      data: {
        currentStatus: parsed.data.status,
        internalNotes:
          parsed.data.internalNotes !== undefined
            ? parsed.data.internalNotes
            : existing.internalNotes,
      },
    });

    if (existing.currentStatus !== parsed.data.status) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId: id,
          fromStatus: existing.currentStatus,
          toStatus: parsed.data.status,
          reason: parsed.data.reason ?? "Updated by administrator.",
          changedByAdminId: auth.admin.id,
        },
      });
    }

    await recordAuditLog(tx, {
      adminId: auth.admin.id,
      action: "APPLICATION_UPDATED",
      entityType: "Application",
      entityId: id,
      metadata: {
        fromStatus: existing.currentStatus,
        toStatus: parsed.data.status,
      },
    });

    return app;
  });

  return NextResponse.json(updated);
}
