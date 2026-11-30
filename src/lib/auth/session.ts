import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import type { AdminRoleName } from "@prisma/client";
import { getAppConfig } from "@/lib/config/env";
import { getPrisma } from "@/lib/db/prisma";

export const ADMIN_SESSION_COOKIE = "osn_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

export interface AdminSessionUser {
  id: string;
  email: string;
  fullName: string;
  roleName: AdminRoleName;
  permissions: string[];
}

function getSecretKey(): Uint8Array {
  const { AUTH_SESSION_SECRET } = getAppConfig();
  return new TextEncoder().encode(AUTH_SESSION_SECRET);
}

/**
 * Signs an HTTP-only admin session JWT.
 */
export async function createAdminSessionToken(
  adminId: string,
  email: string
): Promise<string> {
  return new SignJWT({ email })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

/**
 * Attaches the signed admin session cookie to a NextResponse.
 */
export function attachAdminSessionCookie(
  res: NextResponse,
  token: string
): void {
  const cfg = getAppConfig();
  res.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: cfg.APP_ENV !== "development",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

/**
 * Clears the admin session cookie.
 */
export function clearAdminSessionCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
}

/**
 * Reads and verifies the current authenticated administrator from cookies and PostgreSQL.
 */
export async function getCurrentAdmin(): Promise<AdminSessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    const adminId = payload.sub;
    if (!adminId) {
      return null;
    }

    const prisma = getPrisma();
    const admin = await prisma.administrator.findUnique({
      where: { id: adminId },
      include: { role: true },
    });

    if (!admin || !admin.isActive) {
      return null;
    }

    const permissions = Array.isArray(admin.role.permissionsJson)
      ? (admin.role.permissionsJson.filter(
          (p): p is string => typeof p === "string"
        ) as string[])
      : [];

    return {
      id: admin.id,
      email: admin.email,
      fullName: admin.fullName,
      roleName: admin.role.name,
      permissions,
    };
  } catch {
    return null;
  }
}

/**
 * Validates Origin/Referer and Sec-Fetch-Site headers on state-changing admin mutations.
 */
export function verifyMutationOrigin(req: NextRequest): NextResponse | null {
  const secFetchSite = req.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return NextResponse.json(
      { error: "CSRF_FORBIDDEN", message: "Cross-site mutation rejected." },
      { status: 403 }
    );
  }

  const cfg = getAppConfig();
  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(cfg.NEXT_PUBLIC_APP_URL).origin);
  } catch {
    // ignore malformed URL
  }
  const host = req.headers.get("host");
  if (host) {
    allowedOrigins.add(`http://${host}`);
    allowedOrigins.add(`https://${host}`);
  }

  const origin = req.headers.get("origin");
  if (origin) {
    if (!allowedOrigins.has(origin)) {
      return NextResponse.json(
        { error: "CSRF_FORBIDDEN", message: "Unexpected request origin." },
        { status: 403 }
      );
    }
    return null;
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowedOrigins.has(refOrigin)) {
        return NextResponse.json(
          { error: "CSRF_FORBIDDEN", message: "Unexpected request referer." },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { error: "CSRF_FORBIDDEN", message: "Invalid referer header." },
        { status: 403 }
      );
    }
  }

  return null;
}

/**
 * Enforces authentication and optional RBAC permission on admin Route Handlers.
 */
export async function requireAdmin(
  requiredPermission?: string,
  req?: NextRequest
): Promise<
  | { admin: AdminSessionUser; errorResponse?: never }
  | { admin?: never; errorResponse: NextResponse }
> {
  if (req && ["POST", "PATCH", "PUT", "DELETE"].includes(req.method)) {
    const csrfError = verifyMutationOrigin(req);
    if (csrfError) {
      return { errorResponse: csrfError };
    }
  }

  const admin = await getCurrentAdmin();
  if (!admin) {
    return {
      errorResponse: NextResponse.json(
        { error: "UNAUTHORIZED", message: "Administrator sign-in required." },
        { status: 401 }
      ),
    };
  }

  if (
    requiredPermission &&
    admin.roleName !== "SUPER_ADMIN" &&
    !admin.permissions.includes(requiredPermission)
  ) {
    return {
      errorResponse: NextResponse.json(
        {
          error: "FORBIDDEN",
          message: "You do not have permission to perform this action.",
        },
        { status: 403 }
      ),
    };
  }

  return { admin };
}
