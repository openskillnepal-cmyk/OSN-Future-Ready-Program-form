import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";

export async function GET() {
  const auth = await requireAdmin("applications:read");
  if (auth.errorResponse) return auth.errorResponse;

  const prisma = getPrisma();
  const programme = await prisma.programme.findFirst({
    where: { isActive: true },
    include: {
      wards: { orderBy: { wardNumber: "asc" } },
    },
  });

  if (!programme) {
    return NextResponse.json({
      totalApplications: 0,
      physicalCapacity: 50,
      selectedPhysical: 0,
      physicalSeatsRemaining: 50,
      selectedOnline: 0,
      byWard: [],
      byStatus: [],
      recentTrend: [],
    });
  }

  const [totalApplications, statusCounts, wardCounts, recentApps] =
    await Promise.all([
      prisma.application.count({ where: { programmeId: programme.id } }),
      prisma.application.groupBy({
        by: ["currentStatus"],
        where: { programmeId: programme.id },
        _count: { _all: true },
      }),
      prisma.application.groupBy({
        by: ["wardId"],
        where: { programmeId: programme.id },
        _count: { _all: true },
      }),
      prisma.application.findMany({
        where: { programmeId: programme.id },
        select: { submittedAt: true },
        orderBy: { submittedAt: "asc" },
      }),
    ]);

  const statusMap = new Map<string, number>();
  for (const row of statusCounts) {
    statusMap.set(row.currentStatus, row._count._all);
  }

  const wardCountMap = new Map<string, number>();
  for (const row of wardCounts) {
    wardCountMap.set(row.wardId, row._count._all);
  }

  const selectedPhysical = statusMap.get("SELECTED_PHYSICAL") ?? 0;
  const selectedOnline = statusMap.get("SELECTED_ONLINE") ?? 0;

  const dayMap = new Map<string, number>();
  for (const app of recentApps) {
    const day = app.submittedAt.toISOString().slice(0, 10);
    dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  }

  return NextResponse.json({
    totalApplications,
    physicalCapacity: programme.physicalCapacity,
    selectedPhysical,
    physicalSeatsRemaining: Math.max(
      0,
      programme.physicalCapacity - selectedPhysical
    ),
    selectedOnline,
    byWard: programme.wards.map((w) => ({
      wardNumber: w.wardNumber,
      nameEn: w.nameEn,
      count: wardCountMap.get(w.id) ?? 0,
    })),
    byStatus: Array.from(statusMap.entries()).map(([status, count]) => ({
      status,
      count,
    })),
    recentTrend: Array.from(dayMap.entries()).map(([date, count]) => ({
      date,
      count,
    })),
  });
}
