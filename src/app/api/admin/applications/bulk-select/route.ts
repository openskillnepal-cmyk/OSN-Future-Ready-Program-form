import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { adminBulkSelectionSchema } from "@/lib/validation/admin";
import {
  ApplicationNotFoundError,
  InvalidCohortError,
  PhysicalCapacityExceededError,
  applySelectionDecision,
} from "@/lib/selection/service";
import { getPrisma } from "@/lib/db/prisma";
import { sendNotification } from "@/lib/email/adapter";

export async function POST(req: NextRequest) {
  const auth = await requireAdmin("selection:approve", req);
  if (auth.errorResponse) return auth.errorResponse;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = adminBulkSelectionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "VALIDATION_ERROR", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const uniqueIds = Array.from(new Set(parsed.data.applicationIds));
  const ipAddress =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
  const prisma = getPrisma();

  const succeeded: string[] = [];
  const failed: Array<{ id: string; code: string; error: string }> = [];

  for (const applicationId of uniqueIds) {
    try {
      await applySelectionDecision({
        applicationId,
        decision: parsed.data.decision,
        adminId: auth.admin.id,
        cohortId: parsed.data.cohortId,
        rationale: parsed.data.rationale,
        ipAddress,
      });

      succeeded.push(applicationId);

      const appWithApplicant = await prisma.application.findUnique({
        where: { id: applicationId },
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
          applicationId,
          recipientEmail: appWithApplicant.applicant.email,
          templateKey,
          vars: {
            applicantName: appWithApplicant.applicant.fullName,
            referenceNumber: appWithApplicant.referenceNumber,
            statusLabel: parsed.data.decision,
          },
        }).catch((err) => console.error("Bulk selection email failed:", err));
      }
    } catch (err) {
      if (err instanceof PhysicalCapacityExceededError) {
        failed.push({
          id: applicationId,
          code: "PHYSICAL_CAPACITY_EXCEEDED",
          error: err.message,
        });
      } else if (err instanceof ApplicationNotFoundError) {
        failed.push({
          id: applicationId,
          code: "APPLICATION_NOT_FOUND",
          error: "Application not found",
        });
      } else if (err instanceof InvalidCohortError) {
        failed.push({
          id: applicationId,
          code: "INVALID_COHORT",
          error: err.message,
        });
      } else {
        console.error("Bulk selection unexpected error:", err);
        failed.push({
          id: applicationId,
          code: "INTERNAL_ERROR",
          error: "Unexpected error while applying selection",
        });
      }
    }
  }

  if (
    succeeded.length === 0 &&
    failed.length > 0 &&
    failed.every((f) => f.code === "PHYSICAL_CAPACITY_EXCEEDED")
  ) {
    return NextResponse.json(
      {
        error: "PHYSICAL_CAPACITY_EXCEEDED",
        message: failed[0]?.error ?? "Physical capacity exceeded",
        decision: parsed.data.decision,
        totalRequested: uniqueIds.length,
        succeeded,
        failed,
      },
      { status: 409 }
    );
  }

  return NextResponse.json(
    {
      decision: parsed.data.decision,
      totalRequested: uniqueIds.length,
      succeeded,
      failed,
    },
    { status: 200 }
  );
}
