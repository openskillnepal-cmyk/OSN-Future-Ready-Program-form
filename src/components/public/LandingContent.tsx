"use client";

import React, { useState } from "react";
import Image from "next/image";
import { withBasePath } from "@/lib/config/paths";
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Compass,
  Cpu,
  Globe,
  Laptop,
  Layers,
  Mail,
  MapPin,
  MonitorPlay,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import type { PublicProgrammeData } from "@/lib/programme/publicData";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";

export function LandingContent({
  programme,
}: {
  programme: PublicProgrammeData;
}) {
  const { locale, dict } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const isNe = locale === "ne";
  const datesText = isNe ? programme.datesNe : programme.datesEn;
  const venueText = isNe ? programme.venueNe : programme.venueEn;
  const feeText = isNe ? programme.feeNe : programme.feeEn;
  const eligibilityText = isNe
    ? programme.eligibilityNe
    : programme.eligibilityEn;

  return (
    <div className="bg-surface-50">
      {/* 1. Hero and Programme Introduction */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <Image
          src={withBasePath("/images/hero-teaching-learning.jpg")}
          alt="AI workshop teaching and learning session"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/90 to-navy-950/65" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(245,158,11,0.18),transparent_48%)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center rounded-xl bg-white/95 px-3.5 py-2 shadow-md ring-1 ring-white/20 backdrop-blur-sm">
              <Image
                src={withBasePath(isNe ? "/images/urlabari-ne.png" : "/images/urlabari-en.png")}
                alt={dict.brand.municipality}
                width={320}
                height={72}
                className="h-12 w-auto object-contain sm:h-14"
                priority
              />
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/50 bg-amber-500/20 px-3.5 py-1.5 text-xs font-semibold text-amber-100 shadow-sm backdrop-blur-sm">
                <MapPin className="h-3.5 w-3.5 text-amber-300" />
                <span>{dict.home.badge}</span>
              </span>
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl">
              {isNe ? programme.nameNe : programme.nameEn}
            </h1>

            <p className="text-base leading-relaxed text-slate-100 sm:text-lg">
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

          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/15 bg-navy-950/60 p-5 shadow-lg backdrop-blur-md transition hover:border-amber-400/40">
              <Users className="mb-2 h-5 w-5 text-accent-500" />
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                {dict.home.physicalSeatsLabel}
              </p>
              <p className="mt-1 text-lg font-bold text-white">
                {dict.home.physicalSeatsValue}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-navy-950/60 p-5 shadow-lg backdrop-blur-md transition hover:border-amber-400/40">
              <MapPin className="mb-2 h-5 w-5 text-accent-500" />
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                {dict.home.wardsLabel}
              </p>
              <p className="mt-1 text-lg font-bold text-white">
                {dict.home.wardsValue}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-navy-950/60 p-5 shadow-lg backdrop-blur-md transition hover:border-amber-400/40">
              <Laptop className="mb-2 h-5 w-5 text-accent-500" />
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                {dict.home.formatLabel}
              </p>
              <p className="mt-1 text-lg font-bold text-white">
                {dict.home.formatValue}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. About the Programme */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-10">
          <div className="max-w-3xl space-y-3">
            <Badge tone="navy">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{dict.brand.tagline}</span>
            </Badge>
            <h2 className="text-2xl font-bold text-navy-950 sm:text-3xl">
              {dict.home.introTitle}
            </h2>
            <p className="text-base leading-relaxed text-slate-700">
              {dict.home.introBody}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Why AI Skills Matter + Using AI vs Building with AI */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <h2 className="text-2xl font-bold text-navy-950 sm:text-3xl">
            {dict.home.whyAiTitle}
          </h2>
          <p className="text-sm text-slate-600 sm:text-base">
            {dict.home.whyAiSubtitle}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {dict.home.whyAiItems.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition-shadow hover:shadow-md"
            >
              <Cpu className="mb-3 h-6 w-6 text-accent-600" />
              <h3 className="text-lg font-bold text-navy-950">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-navy-900/15 bg-white p-6 shadow-xs sm:p-8">
          <h3 className="mb-5 text-lg font-bold text-navy-950 sm:text-xl">
            {dict.home.usingVsBuildingTitle}
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-surface-50 p-5">
              <p className="text-sm font-bold text-navy-900">
                {dict.home.usingAiTitle}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                {dict.home.usingAiBody}
              </p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
              <p className="text-sm font-bold text-navy-950">
                {dict.home.buildingAiTitle}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-800">
                {dict.home.buildingAiBody}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. What Participants Will Learn */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="mb-6 text-2xl font-bold text-navy-950 sm:text-3xl">
            {dict.home.learnTitle}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dict.home.learnItems.map((item, idx) => (
              <div
                key={item}
                className="rounded-2xl border border-slate-200 bg-surface-50 p-5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-navy-900 text-xs font-bold text-white">
                  0{idx + 1}
                </span>
                <p className="mt-3 text-sm font-semibold text-navy-950">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Two-Day Learning Journey */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mb-8 max-w-3xl space-y-2">
          <h2 className="text-2xl font-bold text-navy-950 sm:text-3xl">
            {dict.home.trainingTitle}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            {dict.home.trainingSubtitle}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Day 1 Card */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-navy-900/15 bg-white p-6 shadow-xs">
            <div>
              <Badge tone="navy" className="mb-3">
                <BookOpen className="h-3.5 w-3.5" />
                <span>{dict.home.day1Badge}</span>
              </Badge>
              <h3 className="text-xl font-bold text-navy-950">
                {dict.home.day1Title}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {dict.home.day1Items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 rounded-xl border border-slate-200 bg-surface-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-navy-800">
                {dict.home.day1OutcomeLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {dict.home.day1Outcome}
              </p>
            </div>
          </div>

          {/* Day 2 Card */}
          <div className="flex flex-col justify-between rounded-2xl border-2 border-amber-300/80 bg-white p-6 shadow-xs">
            <div>
              <Badge tone="amber" className="mb-3">
                <Layers className="h-3.5 w-3.5" />
                <span>{dict.home.day2Badge}</span>
              </Badge>
              <h3 className="text-xl font-bold text-navy-950">
                {dict.home.day2Title}
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
                {dict.home.day2Items.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent-600" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                {dict.home.day2OutcomeLabel}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-800">
                {dict.home.day2Outcome}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-2xl border border-navy-900/15 bg-navy-900 px-6 py-5 text-white">
          <Award className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div>
            <p className="text-sm font-bold">{dict.home.closingShowcaseTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {dict.home.closingShowcaseBody}
            </p>
          </div>
        </div>
      </section>

      {/* 6. Training Methodology */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-8 max-w-3xl space-y-2">
            <h2 className="text-2xl font-bold text-navy-950 sm:text-3xl">
              {dict.home.methodologyTitle}
            </h2>
            <p className="text-sm text-slate-600 sm:text-base">
              {dict.home.methodologySubtitle}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dict.home.methodologyCards.map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-slate-200 bg-surface-50 p-5"
              >
                <MonitorPlay className="mb-3 h-5 w-5 text-navy-800" />
                <h3 className="text-sm font-bold text-navy-950">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {card.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Physical & Online Participation Pathways + Process + Wards 1–9 */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 space-y-10">
        <div>
          <h2 className="mb-6 text-2xl font-bold text-navy-950 sm:text-3xl">
            {dict.home.participationTitle}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border-2 border-navy-900/15 bg-white p-6 shadow-xs">
              <div className="mb-3 flex items-center gap-2 text-navy-900">
                <Users className="h-5 w-5 text-accent-600" />
                <h3 className="text-lg font-bold">
                  {dict.home.physicalCardTitle}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">
                {dict.home.physicalCardBody}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="mb-3 flex items-center gap-2 text-navy-900">
                <Globe className="h-5 w-5 text-navy-800" />
                <h3 className="text-lg font-bold">
                  {dict.home.onlineCardTitle}
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">
                {dict.home.onlineCardBody}
              </p>
            </div>
          </div>
        </div>

        <div>
          <h3 className="mb-5 text-xl font-bold text-navy-950">
            {dict.home.processTitle}
          </h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {dict.home.processSteps.map((step) => (
              <div
                key={step.step}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <span className="font-mono text-xs font-bold text-accent-600">
                  {step.step}
                </span>
                <h4 className="mt-1.5 text-sm font-bold text-navy-950">
                  {step.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-5 space-y-1">
            <h3 className="text-lg font-bold text-navy-950 sm:text-xl">
              {dict.home.wardsTitle}
            </h3>
            <p className="text-xs text-slate-600 sm:text-sm">
              {dict.home.wardsSubtitle}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
            {programme.wards.map((ward) => (
              <div
                key={ward.wardNumber}
                className="rounded-xl border border-slate-200 bg-surface-50 px-3 py-3.5 text-center"
              >
                <p className="text-xs font-semibold text-accent-600">
                  #{ward.wardNumber}
                </p>
                <p className="mt-1 text-sm font-bold text-navy-950">
                  {isNe ? ward.nameNe : ward.nameEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Who Should Participate */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 max-w-3xl space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-800">
              <Compass className="h-4 w-4 text-accent-600" />
              <span>{dict.home.wardsValue}</span>
            </div>
            <h2 className="text-2xl font-bold text-navy-950 sm:text-3xl">
              {dict.home.whoShouldTitle}
            </h2>
            <p className="text-sm text-slate-600 sm:text-base">
              {dict.home.whoShouldSubtitle}
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {dict.home.whoShouldItems.map((item) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-xl border border-slate-200 bg-surface-50 p-4"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-navy-800" />
                <p className="text-sm font-medium text-slate-800">{item}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Programme Objectives */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <h2 className="mb-6 text-2xl font-bold text-navy-950 sm:text-3xl">
          {dict.home.objectivesTitle}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {dict.home.objectives.map((obj) => (
            <div
              key={obj}
              className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-sm font-medium text-slate-800">{obj}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. About Open Skill Nepal */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
        <div className="rounded-2xl bg-navy-900 p-8 text-white sm:p-10">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300">
              <Building2 className="h-4 w-4" />
              <span>{dict.brand.municipality}</span>
            </div>
            <h2 className="text-2xl font-bold sm:text-3xl">
              {dict.home.aboutTitle}
            </h2>
            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              {dict.home.aboutBody}
            </p>
          </div>
        </div>
      </section>

      {/* 11. Frequently Asked Questions & Configurable Programme Details */}
      <section className="border-t border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-12">
          <div>
            <h2 className="mb-6 text-2xl font-bold text-navy-950 sm:text-3xl">
              {dict.home.faqTitle}
            </h2>
            <div className="space-y-3">
              {dict.home.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={faq.q}
                    className="rounded-xl border border-slate-200 bg-surface-50"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-navy-950 cursor-pointer"
                    >
                      <span className="text-sm sm:text-base">{faq.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-slate-200 bg-white px-5 py-4 text-sm leading-relaxed text-slate-600 rounded-b-xl">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-6 max-w-2xl space-y-1.5">
              <h2 className="text-xl font-bold text-navy-950 sm:text-2xl">
                {dict.home.contactTitle}
              </h2>
              <p className="text-sm text-slate-600">
                {dict.home.contactSubtitle}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-surface-50 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                  <Calendar className="h-4 w-4 text-accent-600" />
                  <span>{dict.home.datesLabel}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-navy-950">
                  {datesText}
                </p>
                {programme.trainingSchedule.some((d) => d.enabled) && (
                  <ul className="mt-2 space-y-1 text-xs text-slate-700">
                    {programme.trainingSchedule
                      .filter((d) => d.enabled)
                      .map((d) => {
                        const label = isNe
                          ? d.labelNe || d.labelEn || d.date
                          : d.labelEn || d.labelNe || d.date;
                        return (
                          <li key={`${d.date}-${d.startTime}`}>
                            <span className="font-semibold">{label}:</span>{" "}
                            {d.startTime} – {d.endTime}
                          </li>
                        );
                      })}
                  </ul>
                )}
                {(programme.registrationStart || programme.registrationEnd) && (
                  <p className="mt-2 text-xs text-slate-600">
                    {isNe ? "दर्ता अवधि:" : "Registration:"}{" "}
                    {programme.registrationStart ?? "—"} →{" "}
                    {programme.registrationEnd ?? "—"}
                  </p>
                )}
              </div>
              <div className="rounded-xl border border-slate-200 bg-surface-50 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                  <MapPin className="h-4 w-4 text-accent-600" />
                  <span>{dict.home.venueLabel}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-navy-950">
                  {venueText}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-surface-50 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                  <ShieldCheck className="h-4 w-4 text-accent-600" />
                  <span>{dict.home.feeLabel}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-navy-950">
                  {feeText}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-surface-50 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                  <Users className="h-4 w-4 text-navy-800" />
                  <span>{dict.home.eligibilityLabel}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-navy-950">
                  {eligibilityText}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-surface-50 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                  <Mail className="h-4 w-4 text-navy-800" />
                  <span>{dict.home.emailLabel}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-navy-950">
                  {programme.contactEmail}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-surface-50 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase text-slate-500">
                  <Phone className="h-4 w-4 text-navy-800" />
                  <span>{dict.home.phoneLabel}</span>
                </div>
                <p className="mt-2 text-sm font-semibold text-navy-950">
                  {programme.contactPhone}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 12. Final Application CTA */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl bg-gradient-to-r from-navy-950 via-navy-900 to-navy-800 p-8 text-white shadow-sm sm:p-12">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-2xl font-extrabold sm:text-3xl">
                {dict.home.finalCtaTitle}
              </h2>
              <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                {dict.home.finalCtaBody}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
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
    </div>
  );
}
