import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";

export async function GET() {
  const auth = await requireAdmin("applications:read");
  if (auth.errorResponse) return auth.errorResponse;

  const prisma = getPrisma();
  const cohorts = await prisma.trainingCohort.findMany({
    orderBy: { pathway: "asc" },
    include: {
      _count: { select: { enrollments: true } },
      enrollments: {
        take: 100,
        orderBy: { assignedAt: "desc" },
        include: {
          application: {
            select: {
              id: true,
              referenceNumber: true,
              applicant: { select: { fullName: true, mobileNumber: true } },
              ward: { select: { wardNumber: true } },
            },
          },
        },
      },
    },
  });

  return NextResponse.json({ cohorts });
}
