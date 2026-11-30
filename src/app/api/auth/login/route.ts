import { NextResponse } from "next/server";
import { getAppConfig } from "@/lib/config/env";
import {
  OAUTH_STATE_COOKIE,
  OAUTH_VERIFIER_COOKIE,
  generatePkcePair,
  getCognitoAuthorizeUrl,
  isCognitoConfigured,
} from "@/lib/auth/cognito";

export async function GET() {
  const cfg = getAppConfig();
  if (!isCognitoConfigured()) {
    return NextResponse.json(
      {
        error: "COGNITO_NOT_CONFIGURED",
        message:
          "AWS Cognito environment variables are not configured for this environment.",
      },
      { status: 503 }
    );
  }

  const { state, verifier, challenge } = generatePkcePair();
  const authorizeUrl = getCognitoAuthorizeUrl(state, challenge);

  const res = NextResponse.redirect(authorizeUrl);
  const secure = cfg.APP_ENV !== "development";

  res.cookies.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  res.cookies.set(OAUTH_VERIFIER_COOKIE, verifier, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return res;
}
