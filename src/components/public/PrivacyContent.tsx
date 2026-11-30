"use client";

import React from "react";
import { Mail, ShieldCheck } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import { LinkButton } from "@/components/ui/Button";

export function PrivacyContent({ contactEmail }: { contactEmail: string }) {
  const { dict } = useI18n();

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8 space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-800">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>{dict.brand.orgName}</span>
        </div>
        <h1 className="text-2xl font-extrabold text-navy-950 sm:text-3xl">
          {dict.privacy.title}
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          {dict.privacy.subtitle}
        </p>
      </div>

      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        {dict.privacy.sections.map((section) => (
          <section key={section.title} className="space-y-1.5">
            <h2 className="text-base font-bold text-navy-950">
              {section.title}
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              {section.body}
            </p>
          </section>
        ))}

        <section className="border-t border-slate-100 pt-5 space-y-2">
          <h2 className="text-base font-bold text-navy-950">
            {dict.privacy.contactTitle}
          </h2>
          <p className="flex items-center gap-2 text-sm font-medium text-navy-900">
            <Mail className="h-4 w-4 text-accent-600" />
            <span>{contactEmail}</span>
          </p>
        </section>
      </div>

      <div className="mt-8">
        <LinkButton href="/" variant="outline">
          {dict.common.backHome}
        </LinkButton>
      </div>
    </div>
  );
}
