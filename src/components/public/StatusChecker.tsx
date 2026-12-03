"use client";

import React, { useState } from "react";
import { AlertCircle, Clock, Search } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { withBasePath } from "@/lib/config/paths";

interface StatusResult {
  referenceNumber: string;
  applicantName: string;
  programme: { nameEn: string; nameNe: string };
  ward: { wardNumber: number; nameEn: string; nameNe: string };
  currentStatus: string;
  submittedAt: string;
  updatedAt: string;
  timeline: Array<{ toStatus: string; createdAt: string }>;
}

const statusToneMap: Record<
  string,
  "neutral" | "navy" | "amber" | "emerald" | "rose"
> = {
  SUBMITTED: "navy",
  UNDER_REVIEW: "amber",
  SHORTLISTED: "amber",
  SELECTED_PHYSICAL: "emerald",
  SELECTED_ONLINE: "emerald",
  WAITLISTED: "neutral",
  NOT_SELECTED: "rose",
  WITHDRAWN: "neutral",
};

export function StatusChecker() {
  const { locale, dict } = useI18n();
  const isNe = locale === "ne";

  const [referenceNumber, setReferenceNumber] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StatusResult | null>(null);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch(withBasePath("/api/applications/status"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceNumber: referenceNumber.trim().toUpperCase(),
          mobileNumber: mobileNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Unable to locate application.");
        return;
      }
      setResult(data);
    } catch {
      setError("Network error while checking status. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8 space-y-2">
        <h1 className="text-2xl font-extrabold text-navy-950 sm:text-3xl">
          {dict.status.title}
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          {dict.status.subtitle}
        </p>
      </div>

      <form
        onSubmit={handleLookup}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
      >
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy-950">
            {dict.status.referenceLabel}
          </label>
          <input
            type="text"
            required
            placeholder={dict.status.referencePlaceholder}
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm uppercase text-navy-950 focus:border-navy-800 focus:outline-2 focus:outline-navy-900/20"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-navy-950">
            {dict.status.mobileLabel}
          </label>
          <input
            type="tel"
            required
            placeholder={dict.status.mobilePlaceholder}
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-950 focus:border-navy-800 focus:outline-2 focus:outline-navy-900/20"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={loading}
          className="w-full sm:w-auto"
        >
          <Search className="h-4 w-4" />
          <span>
            {loading ? dict.status.checkingButton : dict.status.submitButton}
          </span>
        </Button>
      </form>

      {result && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <p className="font-mono text-xs font-semibold text-slate-500">
                {result.referenceNumber}
              </p>
              <h2 className="text-lg font-bold text-navy-950">
                {isNe ? result.programme.nameNe : result.programme.nameEn}
              </h2>
            </div>
            <Badge tone={statusToneMap[result.currentStatus] ?? "neutral"}>
              {dict.status.statusLabels[result.currentStatus] ??
                result.currentStatus}
            </Badge>
          </div>

          <p className="rounded-xl bg-surface-50 p-4 text-sm text-slate-700">
            {dict.status.statusDescriptions[result.currentStatus] ?? ""}
          </p>

          <div className="grid gap-4 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {dict.status.applicantLabel}
              </p>
              <p className="font-semibold text-navy-950">
                {result.applicantName}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {dict.status.wardLabel}
              </p>
              <p className="font-semibold text-navy-950">
                {isNe ? result.ward.nameNe : result.ward.nameEn}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">
                {dict.status.submittedLabel}
              </p>
              <p className="font-semibold text-navy-950">
                {new Date(result.submittedAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-navy-950">
              <Clock className="h-4 w-4 text-accent-600" />
              <span>{dict.status.timelineTitle}</span>
            </h3>
            <ul className="space-y-2 border-l-2 border-slate-200 pl-4">
              {result.timeline.map((item, idx) => (
                <li key={`${item.toStatus}-${idx}`} className="text-xs">
                  <span className="font-semibold text-navy-950">
                    {dict.status.statusLabels[item.toStatus] ?? item.toStatus}
                  </span>
                  <span className="ml-2 text-slate-500">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
