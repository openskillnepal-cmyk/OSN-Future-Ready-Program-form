import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { adminSelectionSchema } from "@/lib/validation/admin";
import {
  ApplicationNotFoundError,
  InvalidCohortError,
  PhysicalCapacityExceededError,
  applySelectionDecision,
} from "@/lib/selection/service";
import { getPrisma } from "@/lib/db/prisma";
import { sendNotification } from "@/lib/email/adapter";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin("selection:approve", req);
  if (auth.errorResponse) return auth.errorResponse;

  const { id } = await params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = adminSelectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const result = await applySelectionDecision({
      applicationId: id,
      decision: parsed.data.decision,
      adminId: auth.admin.id,
      cohortId: parsed.data.cohortId,
      rationale: parsed.data.rationale,
      ipAddress:
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined,
    });

    const prisma = getPrisma();
    const appWithApplicant = await prisma.application.findUnique({
      where: { id },
      include: { applicant: { select: { fullName: true, email: true } } },
    });

    if (appWithApplicant?.applicant.email) {
      const templateKey =
        parsed.data.decision === "SELECTED_PHYSICAL"
          ? "SELECTED_PHYSICAL"
          : parsed.data.decision === "SELECTED_ONLINE"
            ? "SELECTED_ONLINE"
            : "STATUS_UPDATED";

      await sendNotification({
        applicationId: id,
        recipientEmail: appWithApplicant.applicant.email,
        templateKey,
        vars: {
          applicantName: appWithApplicant.applicant.fullName,
          referenceNumber: appWithApplicant.referenceNumber,
          statusLabel: parsed.data.decision,
        },
      }).catch((err) => console.error("Selection email failed:", err));
    }

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof PhysicalCapacityExceededError) {
      return NextResponse.json(
        { error: "PHYSICAL_CAPACITY_EXCEEDED", message: err.message },
        { status: 409 }
      );
    }
    if (err instanceof InvalidCohortError) {
      return NextResponse.json(
        { error: "INVALID_COHORT", message: err.message },
        { status: 400 }
      );
    }
    if (err instanceof ApplicationNotFoundError) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    console.error("Selection decision error:", err);
    return NextResponse.json(
      { error: "SELECTION_FAILED", message: "Unable to record selection." },
      { status: 500 }
    );
  }
}
