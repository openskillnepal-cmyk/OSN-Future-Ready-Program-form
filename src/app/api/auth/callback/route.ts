import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getAppConfig } from "@/lib/config/env";
import { getPrisma } from "@/lib/db/prisma";
import {
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  exchangeAndVerifyCognitoCode,
} from "@/lib/auth/cognito";
import {
  attachAdminSessionCookie,
  createAdminSessionToken,
} from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/audit/logger";

export async function GET(req: NextRequest) {
  const cfg = getAppConfig();
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
  const verifier = cookieStore.get(OAUTH_VERIFIER_COOKIE)?.value;

  if (!code || !state || !expectedState || state !== expectedState || !verifier) {
    return NextResponse.redirect(
      new URL("/admin?authError=invalid_state", cfg.NEXT_PUBLIC_APP_URL)
    );
  }

  try {
    const claims = await exchangeAndVerifyCognitoCode(code, verifier);
    const prisma = getPrisma();

    // No public administrator registration: match only pre-provisioned active admins.
    let admin = await prisma.administrator.findUnique({
      where: { cognitoSub: claims.sub },
    });

    if (!admin) {
      admin = await prisma.administrator.findUnique({
        where: { email: claims.email },
      });
      if (admin) {
        admin = await prisma.administrator.update({
          where: { id: admin.id },
          data: { cognitoSub: claims.sub },
        });
      }
    }

    if (!admin || !admin.isActive) {
      return NextResponse.redirect(
        new URL("/admin?authError=not_authorized", cfg.NEXT_PUBLIC_APP_URL)
      );
    }

    await prisma.administrator.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    await recordAuditLog(prisma, {
      adminId: admin.id,
      action: "ADMIN_LOGIN",
      entityType: "Administrator",
      entityId: admin.id,
    });

    const sessionToken = await createAdminSessionToken(admin.id, admin.email);
    const res = NextResponse.redirect(
      new URL("/admin", cfg.NEXT_PUBLIC_APP_URL)
    );
    attachAdminSessionCookie(res, sessionToken);
    res.cookies.delete(OAUTH_STATE_COOKIE);
    res.cookies.delete(OAUTH_VERIFIER_COOKIE);
    return res;
  } catch (err) {
    console.error("Cognito callback error:", err);
    return NextResponse.redirect(
      new URL("/admin?authError=callback_failed", cfg.NEXT_PUBLIC_APP_URL)
    );
  }
}
