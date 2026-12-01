import React from "react";
import { getCurrentAdmin } from "@/lib/auth/session";
import { isCognitoConfigured } from "@/lib/auth/cognito";
import { getAppConfig } from "@/lib/config/env";
import { AdminSignIn } from "@/components/admin/AdminSignIn";
import { AdminInbox } from "@/components/admin/AdminInbox";

export const dynamic = "force-dynamic";

export default async function AdminInboxPage({
  searchParams,
}: {
  searchParams: Promise<{ authError?: string }>;
}) {
  const admin = await getCurrentAdmin();
  const resolvedParams = await searchParams;

  if (!admin) {
    const cfg = getAppConfig();
    const cognitoConfigured = isCognitoConfigured();
    return (
      <AdminSignIn
        cognitoConfigured={cognitoConfigured}
        devLoginEnabled={cfg.APP_ENV === "development" && !cognitoConfigured}
        authError={resolvedParams.authError}
      />
    );
  }

  return <AdminInbox admin={admin} />;
}
