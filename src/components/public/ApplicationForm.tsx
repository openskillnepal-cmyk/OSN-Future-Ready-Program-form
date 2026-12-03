"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { useI18n } from "@/i18n/I18nProvider";
import type { PublicProgrammeData } from "@/lib/programme/publicData";
import { withBasePath } from "@/lib/config/paths";
import {
  applicationSubmissionSchema,
  calculateAgeYears,
} from "@/lib/validation/application";
import { Button, LinkButton } from "@/components/ui/Button";

interface FormState {
  fullName: string;
  dateOfBirth: string;
  mobileNumber: string;
  email: string;
  citizenshipNumber: string;
  fatherName: string;
  motherName: string;
  grandfatherName: string;
  wardNumber: string;
  municipality: string;
  institutionOrOrg: string;
  highestQualification: string;
  currentStatusOrOccupation: string;
  aiExperienceLevel: "NONE" | "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  aiExperienceDetails: string;
  preferredPathway: "" | "PHYSICAL" | "ONLINE";
  motivationStatement: string;
  guardianName: string;
  guardianPhone: string;
  guardianConsentGiven: boolean;
}

const inputBase =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-950 placeholder:text-slate-400 focus:border-navy-800 focus:outline-2 focus:outline-navy-900/20";

export function ApplicationForm({
  programme,
}: {
  programme: PublicProgrammeData;
}) {
  const { locale, dict } = useI18n();
  const isNe = locale === "ne";

  const [form, setForm] = useState<FormState>({
    fullName: "",
    dateOfBirth: "",
    mobileNumber: "",
    email: "",
    citizenshipNumber: "",
    fatherName: "",
    motherName: "",
    grandfatherName: "",
    wardNumber: "",
    municipality: programme.municipality,
    institutionOrOrg: "",
    highestQualification: "",
    currentStatusOrOccupation: "",
    aiExperienceLevel: "NONE",
    aiExperienceDetails: "",
    preferredPathway: "",
    motivationStatement: "",
    guardianName: "",
    guardianPhone: "",
    guardianConsentGiven: false,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState<string | null>(null);

  const isMinor = useMemo(() => {
    if (!form.dateOfBirth) return false;
    const parsed = new Date(form.dateOfBirth);
    if (Number.isNaN(parsed.getTime())) return false;
    return calculateAgeYears(parsed) < 18;
  }, [form.dateOfBirth]);

  if (!programme.registrationOpen) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-amber-600" />
          <h1 className="text-2xl font-bold text-navy-950">
            {dict.apply.closedTitle}
          </h1>
          <p className="mt-2 text-sm text-slate-700">{dict.apply.closedBody}</p>
          <div className="mt-6">
            <LinkButton href="/" variant="primary">
              {dict.common.backHome}
            </LinkButton>
          </div>
        </div>
      </div>
    );
  }

  if (referenceNumber) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-700">
            <CheckCircle2 className="h-8 w-8 shrink-0" />
            <h1 className="text-2xl font-bold text-navy-950">
              {dict.apply.successTitle}
            </h1>
          </div>
          <p className="mt-3 text-sm text-slate-700">{dict.apply.successBody}</p>

          <div className="mt-6 rounded-xl border border-navy-900/15 bg-surface-50 p-5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {dict.apply.referenceLabel}
            </p>
            <p className="mt-2 font-mono text-2xl font-extrabold tracking-wider text-navy-950">
              {referenceNumber}
            </p>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-600">
            {dict.apply.keepReferenceNote}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <LinkButton href="/application-status" variant="primary">
              {dict.apply.trackButton}
            </LinkButton>
            <LinkButton href="/" variant="outline">
              {dict.apply.submitAnother}
            </LinkButton>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setFieldErrors({});

    const payload = {
      fullName: form.fullName,
      dateOfBirth: form.dateOfBirth,
      mobileNumber: form.mobileNumber,
      email: form.email,
      citizenshipNumber: form.citizenshipNumber,
      fatherName: form.fatherName,
      motherName: form.motherName,
      grandfatherName: form.grandfatherName,
      wardNumber: form.wardNumber,
      municipality: form.municipality,
      institutionOrOrg: form.institutionOrOrg || undefined,
      highestQualification: form.highestQualification,
      currentStatusOrOccupation: form.currentStatusOrOccupation,
      motivationStatement: form.motivationStatement,
      aiExperienceLevel: form.aiExperienceLevel,
      aiExperienceDetails: form.aiExperienceDetails || undefined,
      preferredPathway: form.preferredPathway || undefined,
      guardianName: form.guardianName || undefined,
      guardianPhone: form.guardianPhone || undefined,
      guardianConsentGiven: form.guardianConsentGiven,
    };

    const parsed = applicationSubmissionSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(withBasePath("/api/applications"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (Array.isArray(data.issues)) {
          const nextErrors: Record<string, string> = {};
          for (const issue of data.issues) {
            if (issue.path && !nextErrors[issue.path]) {
              nextErrors[issue.path] = issue.message;
            }
          }
          setFieldErrors(nextErrors);
        }
        setServerError(data.message || "Unable to submit application.");
        return;
      }

      setReferenceNumber(data.referenceNumber);
    } catch {
      setServerError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 space-y-2">
        <h1 className="text-2xl font-extrabold text-navy-950 sm:text-3xl">
          {dict.apply.title}
        </h1>
        <p className="text-sm text-slate-600 sm:text-base">
          {dict.apply.subtitle}
        </p>
        <p className="text-xs font-medium text-slate-500">
          {dict.common.mandatoryNote}
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8" noValidate>
        {/* Section 1: Applicant Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-navy-950">
            {dict.apply.personalSection}
          </h2>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-navy-950">
              {dict.apply.fullNameLabel} <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className={inputBase}
            />
            {fieldErrors.fullName && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.fullName}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.dobLabel} <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={form.dateOfBirth}
                onChange={(e) =>
                  setForm({ ...form, dateOfBirth: e.target.value })
                }
                className={inputBase}
              />
              {fieldErrors.dateOfBirth && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.dateOfBirth}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.mobileLabel} <span className="text-rose-600">*</span>
              </label>
              <input
                type="tel"
                required
                placeholder="98XXXXXXXX"
                value={form.mobileNumber}
                onChange={(e) =>
                  setForm({ ...form, mobileNumber: e.target.value })
                }
                className={inputBase}
              />
              <p className="mt-1 text-xs text-slate-500">
                {dict.apply.mobileHint}
              </p>
              {fieldErrors.mobileNumber && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.mobileNumber}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.emailLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputBase}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.citizenshipNumberLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.citizenshipNumber}
                onChange={(e) =>
                  setForm({ ...form, citizenshipNumber: e.target.value })
                }
                className={inputBase}
              />
              {fieldErrors.citizenshipNumber && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.citizenshipNumber}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.fatherNameLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.fatherName}
                onChange={(e) =>
                  setForm({ ...form, fatherName: e.target.value })
                }
                className={inputBase}
              />
              {fieldErrors.fatherName && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.fatherName}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.motherNameLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.motherName}
                onChange={(e) =>
                  setForm({ ...form, motherName: e.target.value })
                }
                className={inputBase}
              />
              {fieldErrors.motherName && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.motherName}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.grandfatherNameLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.grandfatherName}
                onChange={(e) =>
                  setForm({ ...form, grandfatherName: e.target.value })
                }
                className={inputBase}
              />
              {fieldErrors.grandfatherName && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.grandfatherName}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Section 2: Location */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-navy-950">
            {dict.apply.locationSection}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.wardLabel} <span className="text-rose-600">*</span>
              </label>
              <select
                required
                value={form.wardNumber}
                onChange={(e) =>
                  setForm({ ...form, wardNumber: e.target.value })
                }
                className={inputBase}
              >
                <option value="">{dict.apply.wardPlaceholder}</option>
                {programme.wards.map((w) => (
                  <option key={w.wardNumber} value={w.wardNumber}>
                    {isNe ? w.nameNe : w.nameEn}
                  </option>
                ))}
              </select>
              {fieldErrors.wardNumber && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.wardNumber}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.municipalityLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.municipality}
                onChange={(e) =>
                  setForm({ ...form, municipality: e.target.value })
                }
                className={inputBase}
              />
              {fieldErrors.municipality && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.municipality}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Section 3: Background & Motivation */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-navy-950">
            {dict.apply.backgroundSection}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.statusLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                placeholder={dict.apply.statusPlaceholder}
                value={form.currentStatusOrOccupation}
                onChange={(e) =>
                  setForm({
                    ...form,
                    currentStatusOrOccupation: e.target.value,
                  })
                }
                className={inputBase}
              />
              {fieldErrors.currentStatusOrOccupation && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.currentStatusOrOccupation}
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.institutionLabel}{" "}
                <span className="text-xs font-normal text-slate-500">
                  ({dict.common.optionalTag})
                </span>
              </label>
              <input
                type="text"
                value={form.institutionOrOrg}
                onChange={(e) =>
                  setForm({ ...form, institutionOrOrg: e.target.value })
                }
                className={inputBase}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.qualificationLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <select
                required
                value={form.highestQualification}
                onChange={(e) =>
                  setForm({ ...form, highestQualification: e.target.value })
                }
                className={inputBase}
              >
                <option value="" disabled>
                  {dict.apply.qualificationPlaceholder}
                </option>
                {(
                  [
                    "SEE",
                    "PLUS_TWO",
                    "DIPLOMA",
                    "BACHELOR",
                    "MASTER",
                    "PHD",
                    "OTHER",
                  ] as const
                ).map((q) => (
                  <option key={q} value={q}>
                    {dict.apply.qualificationOptions[q]}
                  </option>
                ))}
              </select>
              {fieldErrors.highestQualification && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.highestQualification}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.aiExperienceLabel}{" "}
                <span className="text-rose-600">*</span>
              </label>
              <select
                value={form.aiExperienceLevel}
                onChange={(e) =>
                  setForm({
                    ...form,
                    aiExperienceLevel: e.target
                      .value as FormState["aiExperienceLevel"],
                  })
                }
                className={inputBase}
              >
                <option value="NONE">{dict.apply.aiLevels.NONE}</option>
                <option value="BEGINNER">{dict.apply.aiLevels.BEGINNER}</option>
                <option value="INTERMEDIATE">
                  {dict.apply.aiLevels.INTERMEDIATE}
                </option>
                <option value="ADVANCED">{dict.apply.aiLevels.ADVANCED}</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                {dict.apply.pathwayLabel}{" "}
                <span className="text-xs font-normal text-slate-500">
                  ({dict.common.optionalTag})
                </span>
              </label>
              <select
                value={form.preferredPathway}
                onChange={(e) =>
                  setForm({
                    ...form,
                    preferredPathway: e.target
                      .value as FormState["preferredPathway"],
                  })
                }
                className={inputBase}
              >
                <option value="">{dict.apply.pathwayAny}</option>
                <option value="PHYSICAL">{dict.apply.pathwayPhysical}</option>
                <option value="ONLINE">{dict.apply.pathwayOnline}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-navy-950">
              {dict.apply.aiDetailsLabel}{" "}
              <span className="text-xs font-normal text-slate-500">
                ({dict.common.optionalTag})
              </span>
            </label>
            <input
              type="text"
              value={form.aiExperienceDetails}
              onChange={(e) =>
                setForm({ ...form, aiExperienceDetails: e.target.value })
              }
              className={inputBase}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-navy-950">
              {dict.apply.motivationLabel}{" "}
              <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={form.motivationStatement}
              onChange={(e) =>
                setForm({ ...form, motivationStatement: e.target.value })
              }
              className={inputBase}
            />
            <p className="mt-1 text-xs text-slate-500">
              {dict.apply.motivationHint}
            </p>
            {fieldErrors.motivationStatement && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.motivationStatement}
              </p>
            )}
          </div>
        </section>

        {/* Section 4: Dynamic Minor Guardian Consent (<18) */}
        {isMinor && (
          <section className="rounded-2xl border-2 border-amber-300 bg-amber-50/60 p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-navy-950">
                {dict.apply.guardianSection}
              </h2>
              <p className="mt-1 text-xs text-amber-900">
                {dict.apply.guardianNotice}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                  {dict.apply.guardianNameLabel}{" "}
                  <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.guardianName}
                  onChange={(e) =>
                    setForm({ ...form, guardianName: e.target.value })
                  }
                  className={inputBase}
                />
                {fieldErrors.guardianName && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.guardianName}
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-navy-950">
                  {dict.apply.guardianPhoneLabel}{" "}
                  <span className="text-rose-600">*</span>
                </label>
                <input
                  type="tel"
                  required
                  placeholder="98XXXXXXXX"
                  value={form.guardianPhone}
                  onChange={(e) =>
                    setForm({ ...form, guardianPhone: e.target.value })
                  }
                  className={inputBase}
                />
                {fieldErrors.guardianPhone && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.guardianPhone}
                  </p>
                )}
              </div>
            </div>

            <label className="flex items-start gap-3 text-sm text-navy-950 cursor-pointer">
              <input
                type="checkbox"
                checked={form.guardianConsentGiven}
                onChange={(e) =>
                  setForm({ ...form, guardianConsentGiven: e.target.checked })
                }
                className="mt-1 h-4 w-4 rounded border-slate-300"
              />
              <span>{dict.apply.guardianConsentLabel}</span>
            </label>
            {fieldErrors.guardianConsentGiven && (
              <p className="text-xs text-rose-600">
                {fieldErrors.guardianConsentGiven}
              </p>
            )}
          </section>
        )}

        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            {dict.apply.privacyAck}{" "}
            <Link
              href="/privacy"
              className="font-semibold text-navy-900 underline"
            >
              {dict.nav.privacy}
            </Link>
          </p>

          <Button
            type="submit"
            variant="secondary"
            size="lg"
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? dict.apply.submittingButton : dict.apply.submitButton}
          </Button>
        </div>
      </form>
    </div>
  );
}
