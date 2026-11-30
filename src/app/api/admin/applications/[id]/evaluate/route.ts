import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { adminEvaluationSchema } from "@/lib/validation/admin";
import { recordAuditLog } from "@/lib/audit/logger";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("evaluations:write", req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = adminEvaluationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const totalScore = Object.values(parsed.data.criteriaScores).reduce(
    (sum, n) => sum + n,
    0
  );

  const prisma = getPrisma();
  const app = await prisma.application.findUnique({ where: { id } });
  if (!app) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const evaluation = await prisma.$transaction(async (tx) => {
    const saved = await tx.evaluation.upsert({
      where: {
        applicationId_evaluatorAdminId: {
          applicationId: id,
          evaluatorAdminId: auth.admin.id,
        },
      },
      update: {
        criteriaScoresJson: parsed.data.criteriaScores,
        totalScore,
        recommendation: parsed.data.recommendation,
        comments: parsed.data.comments ?? null,
      },
      create: {
        applicationId: id,
        evaluatorAdminId: auth.admin.id,
        criteriaScoresJson: parsed.data.criteriaScores,
        totalScore,
        recommendation: parsed.data.recommendation,
        comments: parsed.data.comments ?? null,
      },
    });

    await recordAuditLog(tx, {
      adminId: auth.admin.id,
      action: "EVALUATION_SAVED",
      entityType: "Application",
      entityId: id,
      metadata: {
        totalScore,
        recommendation: parsed.data.recommendation,
      },
    });

    return saved;
  });

  return NextResponse.json(evaluation);
}
