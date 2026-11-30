import { NextRequest, NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  verifyMutationOrigin,
} from "@/lib/auth/session";

export async function POST(req: NextRequest) {
  const csrfError = verifyMutationOrigin(req);
  if (csrfError) return csrfError;

  const res = NextResponse.json({ ok: true });
  clearAdminSessionCookie(res);
  return res;
}
