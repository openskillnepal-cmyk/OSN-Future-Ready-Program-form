import { NextResponse } from "next/server";
import { getAppConfig } from "@/lib/config/env";

export const dynamic = "force-dynamic";

export async function GET() {
  const config = getAppConfig();

  return NextResponse.json(
    {
      status: "ok",
      service: "osn-future-ready-portal",
      environment: config.APP_ENV,
      database: config.DATABASE_URL ? "configured" : "pending_phase_2",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
