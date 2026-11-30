"use client";

import React from "react";
import { ArrowRight, CheckCircle2, MapPin, Users } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";

export default function HomePage() {
  const { dict } = useI18n();

  return (
    <div className="bg-surface-50">
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl space-y-6">
            <Badge
              tone="amber"
              className="border-amber-400/30 bg-amber-400/15 text-amber-200"
            >
              <MapPin className="h-3.5 w-3.5" />
              <span>{dict.home.badge}</span>
            </Badge>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
              {dict.home.heroTitle}
            </h1>

            <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
              {dict.home.heroSubtitle}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <LinkButton href="/apply" variant="secondary" size="lg">
                <span>{dict.common.applyNow}</span>
                <ArrowRight className="h-4 w-4" />
              </LinkButton>
              <LinkButton
                href="/application-status"
                variant="outline"
                size="lg"
                className="border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                {dict.common.checkStatus}
              </LinkButton>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="mb-6 text-xl font-bold text-navy-950">
          {dict.home.highlightsTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <Users className="mb-3 h-6 w-6 text-accent-600" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {dict.home.physicalSeatsLabel}
            </p>
            <p className="mt-1 text-lg font-bold text-navy-950">
              {dict.home.physicalSeatsValue}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <MapPin className="mb-3 h-6 w-6 text-navy-800" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {dict.home.wardsLabel}
            </p>
            <p className="mt-1 text-lg font-bold text-navy-950">
              {dict.home.wardsValue}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <CheckCircle2 className="mb-3 h-6 w-6 text-emerald-600" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {dict.home.formatLabel}
            </p>
            <p className="mt-1 text-lg font-bold text-navy-950">
              {dict.home.formatValue}
            </p>
          </div>
        </div>

        <p className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
          {dict.home.pathwayNote}
        </p>
      </section>
    </div>
  );
}
