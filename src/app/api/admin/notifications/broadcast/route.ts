import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { sendNotification } from "@/lib/email/adapter";
import { recordAuditLog } from "@/lib/audit/logger";

const broadcastSchema = z.object({
  pathway: z.enum(["PHYSICAL", "ONLINE"]),
  title: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(4000),
});

export async function POST(req: NextRequest) {
  const auth = await requireAdmin("cohorts:manage", req);
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = broadcastSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const prisma = getPrisma();
  const enrollments = await prisma.cohortEnrollment.findMany({
    where: {
      cohort: { pathway: parsed.data.pathway },
    },
    include: {
      application: {
        select: {
          id: true,
          applicant: { select: { fullName: true, email: true } },
        },
      },
    },
  });

  let dispatched = 0;
  for (const row of enrollments) {
    const email = row.application.applicant.email;
    if (!email) continue;
    await sendNotification({
      applicationId: row.application.id,
      recipientEmail: email,
      templateKey: "PROGRAMME_ANNOUNCEMENT",
      vars: {
        applicantName: row.application.applicant.fullName,
        title: parsed.data.title,
        message: parsed.data.message,
      },
    });
    dispatched += 1;
  }

  await recordAuditLog(prisma, {
    adminId: auth.admin.id,
    action: "COHORT_ANNOUNCEMENT_SENT",
    entityType: "TrainingCohort",
    entityId: parsed.data.pathway,
    metadata: { title: parsed.data.title, dispatched },
  });

  return NextResponse.json({ ok: true, dispatched });
}
