import { NextRequest, NextResponse } from "next/server";
import type { ApplicationStatus, Prisma, TrainingPathway } from "@prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";

export async function GET(req: NextRequest) {
  const auth = await requireAdmin("applications:read");
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const wardParam = searchParams.get("ward");
  const statusParam = searchParams.get("status");
  const pathwayParam = searchParams.get("pathway");
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const pageSize = Math.min(
    100,
    Math.max(1, Number(searchParams.get("pageSize") || "25"))
  );

  const where: Prisma.ApplicationWhereInput = {};

  if (wardParam) {
    const wardNum = Number(wardParam);
    if (wardNum >= 1 && wardNum <= 9) {
      where.ward = { wardNumber: wardNum };
    }
  }

  if (statusParam) {
    where.currentStatus = statusParam as ApplicationStatus;
  }

  if (pathwayParam === "PHYSICAL" || pathwayParam === "ONLINE") {
    where.preferredPathway = pathwayParam as TrainingPathway;
  }

  if (q) {
    where.OR = [
      { referenceNumber: { contains: q, mode: "insensitive" } },
      { applicant: { fullName: { contains: q, mode: "insensitive" } } },
      { applicant: { mobileNumber: { contains: q } } },
      { institutionOrOrg: { contains: q, mode: "insensitive" } },
    ];
  }

  const prisma = getPrisma();
  const [total, items] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.findMany({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: { submittedAt: "desc" },
      include: {
        applicant: {
          select: {
            fullName: true,
            mobileNumber: true,
            email: true,
            dateOfBirth: true,
            guardianConsentGiven: true,
          },
        },
        ward: {
          select: { wardNumber: true, nameEn: true },
        },
        evaluations: {
          select: { totalScore: true, recommendation: true },
        },
        selectionDecision: {
          select: { decision: true, decidedAt: true, isFinal: true },
        },
      },
    }),
  ]);

  return NextResponse.json({
    total,
    page,
    pageSize,
    items,
  });
}
