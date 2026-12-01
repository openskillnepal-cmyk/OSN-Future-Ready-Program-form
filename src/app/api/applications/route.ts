import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { generateReferenceNumber } from "@/lib/db/reference";
import { checkRateLimit } from "@/lib/rate-limit/memory";
import {
  applicationSubmissionSchema,
  calculateAgeYears,
  normalizeNepalMobile,
} from "@/lib/validation/application";
import { sendNotification } from "@/lib/email/adapter";

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`apply:${ip}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: "Too many submission attempts. Please try again shortly.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = applicationSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "Please review the highlighted form fields.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const prisma = getPrisma();

  const programme = await prisma.programme.findFirst({
    where: { isActive: true },
    include: { settings: true },
  });

  if (!programme) {
    return NextResponse.json(
      {
        error: "PROGRAMME_UNAVAILABLE",
        message: "No active programme is currently accepting applications.",
      },
      { status: 503 }
    );
  }

  if (programme.settings && !programme.settings.registrationOpen) {
    return NextResponse.json(
      {
        error: "REGISTRATION_CLOSED",
        message: "Applications for this programme are currently closed.",
      },
      { status: 403 }
    );
  }

  const ward = await prisma.ward.findUnique({
    where: {
      programmeId_wardNumber: {
        programmeId: programme.id,
        wardNumber: data.wardNumber,
      },
    },
  });

  if (!ward) {
    return NextResponse.json(
      { error: "INVALID_WARD", message: "Selected ward is not valid." },
      { status: 400 }
    );
  }

  const isMinor = calculateAgeYears(data.dateOfBirth) < 18;
  const normalizedGuardianPhone = data.guardianPhone
    ? normalizeNepalMobile(data.guardianPhone)
    : null;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existingApplicant = await tx.applicant.findUnique({
        where: { mobileNumber: data.mobileNumber },
      });

      if (existingApplicant) {
        const duplicate = await tx.application.findUnique({
          where: {
            programmeId_applicantId: {
              programmeId: programme.id,
              applicantId: existingApplicant.id,
            },
          },
          select: { referenceNumber: true },
        });

        if (duplicate) {
          return { duplicate: true as const };
        }
      }

      const applicant = existingApplicant
        ? await tx.applicant.update({
            where: { id: existingApplicant.id },
            data: {
              fullName: data.fullName,
              dateOfBirth: data.dateOfBirth,
              email: data.email,
              citizenshipNumber: data.citizenshipNumber,
              fatherName: data.fatherName,
              motherName: data.motherName,
              grandfatherName: data.grandfatherName,
              guardianName: isMinor ? data.guardianName : null,
              guardianPhone: isMinor ? normalizedGuardianPhone : null,
              guardianConsentGiven: isMinor ? true : false,
              guardianConsentAt: isMinor ? new Date() : null,
            },
          })
        : await tx.applicant.create({
            data: {
              fullName: data.fullName,
              dateOfBirth: data.dateOfBirth,
              mobileNumber: data.mobileNumber,
              email: data.email,
              citizenshipNumber: data.citizenshipNumber,
              fatherName: data.fatherName,
              motherName: data.motherName,
              grandfatherName: data.grandfatherName,
              guardianName: isMinor ? data.guardianName : null,
              guardianPhone: isMinor ? normalizedGuardianPhone : null,
              guardianConsentGiven: isMinor ? true : false,
              guardianConsentAt: isMinor ? new Date() : null,
            },
          });

      const referenceNumber = generateReferenceNumber(2026);
      const application = await tx.application.create({
        data: {
          referenceNumber,
          programmeId: programme.id,
          applicantId: applicant.id,
          wardId: ward.id,
          municipality: data.municipality,
          institutionOrOrg: data.institutionOrOrg ?? null,
          highestQualification: data.highestQualification,
          currentStatusOrOccupation: data.currentStatusOrOccupation,
          motivationStatement: data.motivationStatement,
          aiExperienceLevel: data.aiExperienceLevel,
          aiExperienceDetails: data.aiExperienceDetails ?? null,
          preferredPathway: data.preferredPathway ?? null,
          currentStatus: "SUBMITTED",
        },
        select: {
          id: true,
          referenceNumber: true,
          currentStatus: true,
          submittedAt: true,
        },
      });

      await tx.applicationStatusHistory.create({
        data: {
          applicationId: application.id,
          fromStatus: null,
          toStatus: "SUBMITTED",
          reason: "Application submitted via public portal.",
        },
      });

      return { duplicate: false as const, application };
    });

    if (result.duplicate) {
      return NextResponse.json(
        {
          error: "DUPLICATE_APPLICATION",
          message:
            "An application with this mobile number has already been submitted for this programme.",
        },
        { status: 409 }
      );
    }

    const notificationTasks: Array<Promise<unknown>> = [];
    if (data.email) {
      notificationTasks.push(
        sendNotification({
          applicationId: result.application.id,
          recipientEmail: data.email,
          templateKey: "APPLICATION_SUBMITTED",
          idempotencyKey: `app-submitted:${result.application.id}`,
          vars: {
            applicantName: data.fullName,
            referenceNumber: result.application.referenceNumber,
          },
        })
      );
    }

    notificationTasks.push(
      sendNotification({
        applicationId: result.application.id,
        recipientEmail: "admin@openskillnepal.com",
        templateKey: "ADMIN_NEW_APPLICATION_ALERT",
        idempotencyKey: `admin-alert:${result.application.id}`,
        vars: {
          applicantName: data.fullName,
          referenceNumber: result.application.referenceNumber,
          wardName: ward.nameEn,
        },
      })
    );

    await Promise.allSettled(notificationTasks);

    return NextResponse.json(
      {
        referenceNumber: result.application.referenceNumber,
        status: result.application.currentStatus,
        submittedAt: result.application.submittedAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Application submission failed:", error);
    return NextResponse.json(
      {
        error: "SUBMISSION_FAILED",
        message: "Unable to process your application right now.",
      },
      { status: 500 }
    );
  }
}
