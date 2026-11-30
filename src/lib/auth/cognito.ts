import crypto from "crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { getAppConfig } from "@/lib/config/env";

export const OAUTH_STATE_COOKIE = "osn_oauth_state";
export const OAUTH_VERIFIER_COOKIE = "osn_oauth_verifier";

export function isCognitoConfigured(): boolean {
  const cfg = getAppConfig();
  return Boolean(
    cfg.COGNITO_USER_POOL_ID && cfg.COGNITO_CLIENT_ID && cfg.COGNITO_DOMAIN
  );
}

export function generatePkcePair(): {
  state: string;
  verifier: string;
  challenge: string;
} {
  const state = crypto.randomBytes(16).toString("hex");
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
  return { state, verifier, challenge };
}

export function getCognitoAuthorizeUrl(
  state: string,
  codeChallenge: string
): string {
  const cfg = getAppConfig();
  const redirectUri = `${cfg.NEXT_PUBLIC_APP_URL}/api/auth/callback`;
  const domain = cfg.COGNITO_DOMAIN.replace(/\/$/, "");
  const params = new URLSearchParams({
    client_id: cfg.COGNITO_CLIENT_ID,
    response_type: "code",
    scope: "openid email profile",
    redirect_uri: redirectUri,
    state,
    code_challenge_method: "S256",
    code_challenge: codeChallenge,
  });
  return `${domain}/oauth2/authorize?${params.toString()}`;
}

export async function exchangeAndVerifyCognitoCode(
  code: string,
  codeVerifier: string
): Promise<{ sub: string; email: string; name: string }> {
  const cfg = getAppConfig();
  const redirectUri = `${cfg.NEXT_PUBLIC_APP_URL}/api/auth/callback`;
  const domain = cfg.COGNITO_DOMAIN.replace(/\/$/, "");

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    client_id: cfg.COGNITO_CLIENT_ID,
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/x-www-form-urlencoded",
  };
  if (cfg.COGNITO_CLIENT_SECRET) {
    const basic = Buffer.from(
      `${cfg.COGNITO_CLIENT_ID}:${cfg.COGNITO_CLIENT_SECRET}`
    ).toString("base64");
    headers.Authorization = `Basic ${basic}`;
  }

  const tokenRes = await fetch(`${domain}/oauth2/token`, {
    method: "POST",
    headers,
    body: body.toString(),
  });

  if (!tokenRes.ok) {
    throw new Error("Cognito token exchange failed.");
  }

  const tokenData = (await tokenRes.json()) as { id_token?: string };
  if (!tokenData.id_token) {
    throw new Error("Missing id_token from Cognito response.");
  }

  const issuer = `https://cognito-idp.${cfg.AWS_REGION}.amazonaws.com/${cfg.COGNITO_USER_POOL_ID}`;
  const jwks = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks.json`));

  const { payload } = await jwtVerify(tokenData.id_token, jwks, {
    issuer,
    audience: cfg.COGNITO_CLIENT_ID,
  });

  const sub = typeof payload.sub === "string" ? payload.sub : "";
  const email =
    typeof payload.email === "string" ? payload.email.toLowerCase() : "";
  const name =
    typeof payload.name === "string" ? payload.name : email || "Administrator";

  if (!sub || !email) {
    throw new Error("Cognito id_token missing required sub or email claim.");
  }

  return { sub, email, name };
}
