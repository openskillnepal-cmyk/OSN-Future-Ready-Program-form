import { NextResponse } from "next/server";
import { getAppConfig } from "@/lib/config/env";
import { getPrisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = getAppConfig();
  let databaseStatus: "connected" | "unconfigured" | "error" = "unconfigured";

  if (config.DATABASE_URL) {
    try {
      const prisma = getPrisma();
      await prisma.$queryRaw`SELECT 1`;
      databaseStatus = "connected";
    } catch {
      databaseStatus = "error";
    }
  }

  const isHealthy = databaseStatus !== "error";

  return NextResponse.json(
    {
      status: isHealthy ? "ok" : "degraded",
      service: "osn-future-ready-portal",
      environment: config.APP_ENV,
      database: databaseStatus,
      timestamp: new Date().toISOString(),
    },
    { status: isHealthy ? 200 : 503 }
  );
}
