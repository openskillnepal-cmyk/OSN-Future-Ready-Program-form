import { NextRequest, NextResponse } from "next/server";
import { getAppConfig } from "@/lib/config/env";
import { isCognitoConfigured } from "@/lib/auth/cognito";
import { getPrisma } from "@/lib/db/prisma";
import {
  attachAdminSessionCookie,
  createAdminSessionToken,
} from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";

/**
 * Development-only sign-in endpoint when Cognito is not yet provisioned.
 * Strictly disabled in staging/production or whenever Cognito is configured.
 */
export async function POST(req: NextRequest) {
  const cfg = getAppConfig();
  if (cfg.APP_ENV !== "development" || isCognitoConfigured()) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  let body: { email?: string } = {};
  try {
    body = (await req.json()) as { email?: string };
  } catch {
    // Allow empty body to use default dev admin
  }

  const email = (body.email || "admin@openskillnepal.com").toLowerCase().trim();
  const prisma = getPrisma();

  let admin = await prisma.administrator.findUnique({
    where: { email },
  });

  if (!admin && email === "admin@openskillnepal.com") {
    const superAdminRole = await prisma.adminRole.findUnique({
      where: { name: "SUPER_ADMIN" },
    });
    if (superAdminRole) {
      admin = await prisma.administrator.create({
        data: {
          cognitoSub: "dev-local-super-admin",
          email: "admin@openskillnepal.com",
          fullName: "OSN Development Admin",
          roleId: superAdminRole.id,
          isActive: true,
        },
      });
    }
  }

  if (!admin || !admin.isActive) {
    return NextResponse.json(
      { error: "FORBIDDEN", message: "No active administrator for this email." },
      { status: 403 }
    );
  }

  await prisma.administrator.update({
    where: { id: admin.id },
    data: { lastLoginAt: new Date() },
  });

  await recordAuditLog(prisma, {
    adminId: admin.id,
    action: "DEV_ADMIN_LOGIN",
    entityType: "Administrator",
    entityId: admin.id,
  });

  const token = await createAdminSessionToken(admin.id, admin.email);
  const res = NextResponse.json({ ok: true, email: admin.email });
  attachAdminSessionCookie(res, token);
  return res;
}
