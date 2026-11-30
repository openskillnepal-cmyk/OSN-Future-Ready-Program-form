import { NextRequest, NextResponse } from "next/server";
import { getPrisma } from "@/lib/db/prisma";
import { checkRateLimit } from "@/lib/rate-limit/memory";
import { applicationStatusLookupSchema } from "@/lib/validation/application";

function getClientIp(req: NextRequest): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`status:${ip}`, 15, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "RATE_LIMITED",
        message: "Too many status lookup attempts. Please wait and try again.",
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

  const parsed = applicationStatusLookupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "VALIDATION_ERROR",
        message: "Enter a valid reference number and registered mobile number.",
      },
      { status: 400 }
    );
  }

  const { referenceNumber, mobileNumber } = parsed.data;
  const prisma = getPrisma();

  const application = await prisma.application.findUnique({
    where: { referenceNumber },
    select: {
      referenceNumber: true,
      currentStatus: true,
      submittedAt: true,
      updatedAt: true,
      applicant: {
        select: {
          fullName: true,
          mobileNumber: true,
        },
      },
      ward: {
        select: {
          wardNumber: true,
          nameEn: true,
          nameNe: true,
        },
      },
      programme: {
        select: {
          nameEn: true,
          nameNe: true,
        },
      },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        select: {
          toStatus: true,
          createdAt: true,
        },
      },
    },
  });

  if (!application || application.applicant.mobileNumber !== mobileNumber) {
    return NextResponse.json(
      {
        error: "NOT_FOUND",
        message:
          "No matching application was found for the provided reference number and mobile number.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      referenceNumber: application.referenceNumber,
      applicantName: application.applicant.fullName,
      programme: application.programme,
      ward: application.ward,
      currentStatus: application.currentStatus,
      submittedAt: application.submittedAt,
      updatedAt: application.updatedAt,
      timeline: application.statusHistory,
    },
    { status: 200 }
  );
}
