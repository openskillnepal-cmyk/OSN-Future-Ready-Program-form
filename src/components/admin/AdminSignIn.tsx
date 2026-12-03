"use client";

import React, { useState } from "react";
import { Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { withBasePath } from "@/lib/config/paths";

export function AdminSignIn({
  cognitoConfigured,
  devLoginEnabled,
  authError,
}: {
  cognitoConfigured: boolean;
  devLoginEnabled: boolean;
  authError?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(authError ?? null);

  const handleDevLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(withBasePath("/api/auth/dev-login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "Development sign-in failed.");
        return;
      }
      window.location.reload();
    } catch {
      setError("Network error during sign-in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-white">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-950">
              OSN Administration Portal
            </h1>
            <p className="text-xs text-slate-500">
              Authorized Open Skill Nepal personnel only
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            {error === "not_authorized"
              ? "Your account is not provisioned as an active administrator."
              : error}
          </div>
        )}

        {cognitoConfigured ? (
          <a
            href={withBasePath("/api/auth/login")}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-800"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>Sign in with AWS Cognito</span>
          </a>
        ) : devLoginEnabled ? (
          <div className="space-y-3">
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Development mode: AWS Cognito is not configured yet. Use local
              development administrator sign-in (disabled in staging and
              production).
            </p>
            <Button
              type="button"
              variant="primary"
              size="lg"
              disabled={loading}
              onClick={handleDevLogin}
              className="w-full"
            >
              {loading ? "Signing in..." : "Sign in as Development Admin"}
            </Button>
          </div>
        ) : (
          <p className="text-xs text-slate-600">
            AWS Cognito authentication is not configured in this environment.
          </p>
        )}
      </div>
    </div>
  );
}
