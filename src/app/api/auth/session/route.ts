import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth/session";
import { isCognitoConfigured } from "@/lib/auth/cognito";
import { getAppConfig } from "@/lib/config/env";

export async function GET() {
  const cfg = getAppConfig();
  const admin = await getCurrentAdmin();

  return NextResponse.json({
    authenticated: Boolean(admin),
    admin: admin
      ? {
          id: admin.id,
          email: admin.email,
          fullName: admin.fullName,
          roleName: admin.roleName,
          permissions: admin.permissions,
        }
      : null,
    cognitoConfigured: isCognitoConfigured(),
    devLoginEnabled: cfg.APP_ENV === "development" && !isCognitoConfigured(),
  });
}
