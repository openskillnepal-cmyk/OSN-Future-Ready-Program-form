import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { adminCohortUpdateSchema } from "@/lib/validation/admin";
import { recordAuditLog } from "@/lib/audit/logger";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("cohorts:manage", req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = adminCohortUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const existing = await prisma.trainingCohort.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const cohort = await tx.trainingCohort.update({
      where: { id },
      data: parsed.data,
    });

    await recordAuditLog(tx, {
      adminId: auth.admin.id,
      action: "COHORT_UPDATED",
      entityType: "TrainingCohort",
      entityId: id,
      metadata: { status: cohort.status },
    });

    return cohort;
  });

  return NextResponse.json(updated);
}
