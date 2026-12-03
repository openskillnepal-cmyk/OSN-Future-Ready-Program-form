"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Download,
  FileText,
  LogOut,
  Mail,
  Search,
  Settings,
  Shield,
  Users,
} from "lucide-react";
import type { AdminSessionUser } from "@/lib/auth/session";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { withBasePath } from "@/lib/config/paths";

type TabKey = "overview" | "applications" | "cohorts" | "settings" | "audit";

interface OverviewData {
  totalApplications: number;
  physicalCapacity: number;
  selectedPhysical: number;
  physicalSeatsRemaining: number;
  selectedOnline: number;
  byWard: Array<{ wardNumber: number; nameEn: string; count: number }>;
  byStatus: Array<{ status: string; count: number }>;
}

interface ApplicationRow {
  id: string;
  referenceNumber: string;
  currentStatus: string;
  preferredPathway: string | null;
  currentStatusOrOccupation: string;
  aiExperienceLevel: string;
  submittedAt: string;
  applicant: {
    fullName: string;
    mobileNumber: string;
    email: string | null;
    guardianConsentGiven: boolean;
  };
  ward: { wardNumber: number; nameEn: string };
  selectionDecision: { decision: string } | null;
}

interface ApplicationDetail extends ApplicationRow {
  municipality: string;
  institutionOrOrg: string | null;
  highestQualification: string | null;
  motivationStatement: string;
  aiExperienceDetails: string | null;
  internalNotes: string | null;
  applicant: ApplicationRow["applicant"] & {
    dateOfBirth: string;
    citizenshipNumber: string;
    fatherName: string;
    motherName: string;
    grandfatherName: string;
    guardianName: string | null;
    guardianPhone: string | null;
  };
}

interface CohortItem {
  id: string;
  nameEn: string;
  pathway: string;
  capacity: number | null;
  status: "PLANNED" | "ACTIVE" | "COMPLETED";
  announcementEn: string | null;
  announcementNe: string | null;
  _count: { enrollments: number };
}

interface AuditItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  admin: { fullName: string; email: string } | null;
}

export function AdminDashboard({ admin }: { admin: AdminSessionUser }) {
  const [tab, setTab] = useState<TabKey>("overview");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [apps, setApps] = useState<ApplicationRow[]>([]);
  const [cohorts, setCohorts] = useState<CohortItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditItem[]>([]);
  const [search, setSearch] = useState("");
  const [wardFilter, setWardFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedApp, setSelectedApp] = useState<ApplicationDetail | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState("UNDER_REVIEW");
  const [selectionRationale, setSelectionRationale] = useState("");
  const [scores, setScores] = useState({
    motivation: 20,
    readiness: 18,
    application_potential: 18,
    ward_representation: 15,
  });
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkRationale, setBulkRationale] = useState("");
  const [bulkSubmitting, setBulkSubmitting] = useState(false);
  const [bulkFeedbackMsg, setBulkFeedbackMsg] = useState<string | null>(null);
  const [appsTotal, setAppsTotal] = useState(0);
  const [appsPage, setAppsPage] = useState(1);
  const [appsPageSize, setAppsPageSize] = useState(50);

  const [settingsForm, setSettingsForm] = useState({
    registrationOpen: true,
    registrationStart: "",
    registrationEnd: "",
    contactEmail: "",
    contactPhone: "",
    startDateEn: "",
    endDateEn: "",
    startDateNe: "",
    endDateNe: "",
    datesEn: "",
    datesNe: "",
    venueEn: "",
    venueNe: "",
    feeEn: "",
    feeNe: "",
    eligibilityEn: "",
    eligibilityNe: "",
    scheduleRangeStart: "",
    scheduleRangeEnd: "",
    trainingSchedule: [] as Array<{
      date: string;
      labelEn: string;
      labelNe: string;
      startTime: string;
      endTime: string;
      enabled: boolean;
    }>,
  });

  const loadOverview = useCallback(async () => {
    const res = await fetch(withBasePath("/api/admin/overview"));
    if (res.ok) setOverview(await res.json());
  }, []);

  const loadApplications = useCallback(async () => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (wardFilter) params.set("ward", wardFilter);
    if (statusFilter) params.set("status", statusFilter);
    params.set("page", String(appsPage));
    params.set("pageSize", String(appsPageSize));
    const res = await fetch(withBasePath(`/api/admin/applications?${params.toString()}`));
    if (res.ok) {
      const data = await res.json();
      setApps(data.items ?? []);
      setAppsTotal(data.total ?? 0);
    }
  }, [search, wardFilter, statusFilter, appsPage, appsPageSize]);

  useEffect(() => {
    let active = true;
    fetch(withBasePath("/api/admin/overview"))
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setOverview(data);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (tab === "applications") {
      const params = new URLSearchParams();
      if (search) params.set("q", search);
      if (wardFilter) params.set("ward", wardFilter);
      if (statusFilter) params.set("status", statusFilter);
    params.set("page", String(appsPage));
    params.set("pageSize", String(appsPageSize));
      fetch(withBasePath(`/api/admin/applications?${params.toString()}`))
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) {
            setApps(data.items ?? []);
            setAppsTotal(data.total ?? 0);
          }
        });
    } else if (tab === "cohorts") {
      fetch(withBasePath("/api/admin/cohorts"))
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) setCohorts(data.cohorts ?? []);
        });
    } else if (tab === "settings") {
      fetch(withBasePath("/api/admin/settings"))
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) {
            const en = (data.contentEnJson ?? {}) as Record<string, unknown>;
            const ne = (data.contentNeJson ?? {}) as Record<string, unknown>;
            const schedule = Array.isArray(en.trainingSchedule)
              ? (en.trainingSchedule as Array<{
                  date: string;
                  labelEn: string;
                  labelNe: string;
                  startTime: string;
                  endTime: string;
                  enabled: boolean;
                }>)
              : [];
            setSettingsForm({
              registrationOpen: Boolean(data.registrationOpen),
              registrationStart: data.registrationStart
                ? String(data.registrationStart).slice(0, 10)
                : "",
              registrationEnd: data.registrationEnd
                ? String(data.registrationEnd).slice(0, 10)
                : "",
              contactEmail: data.contactEmail ?? "",
              contactPhone: data.contactPhone ?? "",
              startDateEn: String(en.startDateText ?? ""),
              endDateEn: String(en.endDateText ?? ""),
              startDateNe: String(ne.startDateText ?? ""),
              endDateNe: String(ne.endDateText ?? ""),
              datesEn: String(en.datesText ?? ""),
              datesNe: String(ne.datesText ?? ""),
              venueEn: String(en.venueText ?? ""),
              venueNe: String(ne.venueText ?? ""),
              feeEn: String(en.feeText ?? ""),
              feeNe: String(ne.feeText ?? ""),
              eligibilityEn: String(en.eligibilityNotes ?? ""),
              eligibilityNe: String(ne.eligibilityNotes ?? ""),
              scheduleRangeStart: "",
              scheduleRangeEnd: "",
              trainingSchedule: schedule,
            });
          }
        });
    } else if (tab === "audit") {
      fetch(withBasePath("/api/admin/audit"))
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (active && data) setAuditLogs(data.logs ?? []);
        });
    }
    return () => {
      active = false;
    };
  }, [tab, search, wardFilter, statusFilter, appsPage, appsPageSize]);

  const openApplicationDetail = async (id: string) => {
    setFeedbackMsg(null);
    const res = await fetch(withBasePath(`/api/admin/applications/${id}`));
    if (res.ok) {
      const detail = (await res.json()) as ApplicationDetail;
      setSelectedApp(detail);
      setNotesDraft(detail.internalNotes ?? "");
      setStatusDraft(
        ["SUBMITTED", "UNDER_REVIEW", "SHORTLISTED", "WAITLISTED", "NOT_SELECTED", "WITHDRAWN"].includes(
          detail.currentStatus
        )
          ? detail.currentStatus
          : "UNDER_REVIEW"
      );
    }
  };

  const handleSaveStatus = async () => {
    if (!selectedApp) return;
    const res = await fetch(withBasePath(`/api/admin/applications/${selectedApp.id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: statusDraft, internalNotes: notesDraft }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedbackMsg("Status and internal notes updated.");
      loadApplications();
      loadOverview();
      openApplicationDetail(selectedApp.id);
    } else {
      setFeedbackMsg(data.message || "Update failed.");
    }
  };

  const handleSaveEvaluation = async () => {
    if (!selectedApp) return;
    const res = await fetch(
      withBasePath(`/api/admin/applications/${selectedApp.id}/evaluate`),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          criteriaScores: scores,
          recommendation: "RECOMMEND",
        }),
      }
    );
    if (res.ok) {
      setFeedbackMsg("Evaluation score saved.");
    } else {
      setFeedbackMsg("Failed to save evaluation.");
    }
  };

  const handleFinalSelection = async (
    decision:
      | "SELECTED_PHYSICAL"
      | "SELECTED_ONLINE"
      | "WAITLISTED"
      | "NOT_SELECTED"
  ) => {
    if (!selectedApp) return;
    const confirmed = window.confirm(
      `Confirm final human decision "${decision}" for ${selectedApp.referenceNumber}?`
    );
    if (!confirmed) return;

    const res = await fetch(
      withBasePath(`/api/admin/applications/${selectedApp.id}/select`),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          rationale: selectionRationale || undefined,
        }),
      }
    );
    const data = await res.json();
    if (res.ok) {
      setFeedbackMsg(`Final decision recorded: ${decision}`);
      loadApplications();
      loadOverview();
      openApplicationDetail(selectedApp.id);
    } else {
      setFeedbackMsg(data.message || "Selection failed.");
    }
  };

  const visibleSelectedIds = selectedIds.filter((id) =>
    apps.some((a) => a.id === id)
  );

  const toggleSelectAll = () => {
    if (apps.length === 0) return;
    if (visibleSelectedIds.length === apps.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(apps.map((a) => a.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkSelection = async (
    decision:
      | "SELECTED_PHYSICAL"
      | "SELECTED_ONLINE"
      | "WAITLISTED"
      | "NOT_SELECTED"
  ) => {
    if (visibleSelectedIds.length === 0 || bulkSubmitting) return;
    const confirmed = window.confirm(
      `Apply "${decision}" to ${visibleSelectedIds.length} selected applicant(s)?`
    );
    if (!confirmed) return;

    setBulkSubmitting(true);
    setBulkFeedbackMsg(null);
    try {
      const res = await fetch(
        withBasePath("/api/admin/applications/bulk-select"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            applicationIds: visibleSelectedIds,
            decision,
            rationale: bulkRationale.trim() || undefined,
          }),
        }
      );
      const data = (await res.json()) as {
        succeeded?: string[];
        failed?: Array<{ id: string; code: string; error: string }>;
        message?: string;
        error?: string;
      };

      const okCount = data.succeeded?.length ?? 0;
      const failCount = data.failed?.length ?? 0;

      if (res.ok) {
        if (failCount === 0) {
          setBulkFeedbackMsg(
            `Bulk decision "${decision}" applied to ${okCount} applicant(s).`
          );
          setSelectedIds([]);
          setBulkRationale("");
        } else {
          setBulkFeedbackMsg(
            `Applied "${decision}" to ${okCount} applicant(s); ${failCount} failed (${data.failed?.[0]?.error ?? "error"}).`
          );
          setSelectedIds(data.failed?.map((f) => f.id) ?? []);
        }
        loadApplications();
        loadOverview();
      } else {
        setBulkFeedbackMsg(
          data.message || data.error || "Bulk selection failed."
        );
      }
    } catch {
      setBulkFeedbackMsg("Network error while applying bulk selection.");
    } finally {
      setBulkSubmitting(false);
    }
  };

  const handleGenerateScheduleDays = () => {
    if (!settingsForm.scheduleRangeStart || !settingsForm.scheduleRangeEnd) {
      return;
    }
    const start = new Date(settingsForm.scheduleRangeStart + "T00:00:00Z");
    const end = new Date(settingsForm.scheduleRangeEnd + "T00:00:00Z");
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return;
    }
    const existingByDate = new Map(
      settingsForm.trainingSchedule.map((d) => [d.date, d])
    );
    const nextDays: typeof settingsForm.trainingSchedule = [];
    const cur = new Date(start);
    let idx = 1;
    while (cur <= end && idx <= 31) {
      const iso = cur.toISOString().slice(0, 10);
      const prev = existingByDate.get(iso);
      nextDays.push(
        prev ?? {
          date: iso,
          labelEn: `Day ${idx} (${iso})`,
          labelNe: `दिन ${idx} (${iso})`,
          startTime: "10:00",
          endTime: "16:00",
          enabled: true,
        }
      );
      cur.setUTCDate(cur.getUTCDate() + 1);
      idx++;
    }
    setSettingsForm({ ...settingsForm, trainingSchedule: nextDays });
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const composedDatesEn =
      settingsForm.startDateEn && settingsForm.endDateEn
        ? `${settingsForm.startDateEn} to ${settingsForm.endDateEn}`
        : settingsForm.datesEn;
    const composedDatesNe =
      settingsForm.startDateNe && settingsForm.endDateNe
        ? `${settingsForm.startDateNe} देखि ${settingsForm.endDateNe} सम्म`
        : settingsForm.datesNe;

    const res = await fetch(withBasePath("/api/admin/settings"), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        registrationOpen: settingsForm.registrationOpen,
        registrationStart: settingsForm.registrationStart || null,
        registrationEnd: settingsForm.registrationEnd || null,
        contactEmail: settingsForm.contactEmail,
        contactPhone: settingsForm.contactPhone,
        contentEnJson: {
          startDateText: settingsForm.startDateEn,
          endDateText: settingsForm.endDateEn,
          datesText: composedDatesEn,
          venueText: settingsForm.venueEn,
          feeText: settingsForm.feeEn,
          eligibilityNotes: settingsForm.eligibilityEn,
        },
        contentNeJson: {
          startDateText: settingsForm.startDateNe,
          endDateText: settingsForm.endDateNe,
          datesText: composedDatesNe,
          venueText: settingsForm.venueNe,
          feeText: settingsForm.feeNe,
          eligibilityNotes: settingsForm.eligibilityNe,
        },
        trainingSchedule: settingsForm.trainingSchedule,
      }),
    });
    if (res.ok) {
      setFeedbackMsg("Programme settings and schedule saved.");
    }
  };

  const handleLogout = async () => {
    await fetch(withBasePath("/api/auth/logout"), { method: "POST" });
    window.location.reload();
  };

  const tabs: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: "overview", label: "Overview", icon: <ClipboardList className="h-4 w-4" /> },
    { key: "applications", label: "Applications", icon: <FileText className="h-4 w-4" /> },
    { key: "cohorts", label: "Cohorts", icon: <Users className="h-4 w-4" /> },
    { key: "settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
    { key: "audit", label: "Audit Log", icon: <Shield className="h-4 w-4" /> },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h1 className="text-xl font-extrabold text-navy-950">
            OSN Admin Dashboard
          </h1>
          <p className="text-xs text-slate-600">
            Signed in as <span className="font-semibold">{admin.fullName}</span>{" "}
            ({admin.roleName})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/inbox"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Mail className="h-4 w-4" />
            <span>Email Inbox</span>
          </Link>
          <Button type="button" variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setFeedbackMsg(null);
              setTab(t.key);
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              tab === t.key
                ? "bg-navy-900 text-white"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {feedbackMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {tab === "overview" && overview && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Total Applications
              </p>
              <p className="mt-1 text-3xl font-extrabold text-navy-950">
                {overview.totalApplications}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Physical Selected
              </p>
              <p className="mt-1 text-3xl font-extrabold text-emerald-700">
                {overview.selectedPhysical} / {overview.physicalCapacity}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Physical Seats Left
              </p>
              <p className="mt-1 text-3xl font-extrabold text-accent-600">
                {overview.physicalSeatsRemaining}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Online Selected
              </p>
              <p className="mt-1 text-3xl font-extrabold text-navy-800">
                {overview.selectedOnline}
              </p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="mb-4 text-sm font-bold text-navy-950">
                Applications by Ward (Urlabari 1–9)
              </h2>
              <div className="space-y-2.5">
                {overview.byWard.map((w) => (
                  <div key={w.wardNumber} className="flex items-center gap-3 text-xs">
                    <span className="w-16 font-semibold text-slate-700">
                      Ward {w.wardNumber}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-navy-800"
                        style={{
                          width: `${
                            overview.totalApplications > 0
                              ? Math.round(
                                  (w.count / overview.totalApplications) * 100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <span className="w-8 text-right font-bold text-navy-950">
                      {w.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="mb-4 text-sm font-bold text-navy-950">
                Applications by Status
              </h2>
              <div className="space-y-2">
                {overview.byStatus.map((s) => (
                  <div
                    key={s.status}
                    className="flex items-center justify-between rounded-lg bg-surface-50 px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-slate-700">
                      {s.status}
                    </span>
                    <Badge tone="navy">{s.count}</Badge>
                  </div>
                ))}
                {overview.byStatus.length === 0 && (
                  <p className="text-xs text-slate-500">No applications yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "applications" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search name, reference, mobile..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setAppsPage(1);
                }}
                className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={wardFilter}
              onChange={(e) => {
                setWardFilter(e.target.value);
                setAppsPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Wards</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((w) => (
                <option key={w} value={w}>
                  Ward {w}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setAppsPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">All Statuses</option>
              {[
                "SUBMITTED",
                "UNDER_REVIEW",
                "SHORTLISTED",
                "SELECTED_PHYSICAL",
                "SELECTED_ONLINE",
                "WAITLISTED",
                "NOT_SELECTED",
                "WITHDRAWN",
              ].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <a
              href={withBasePath("/api/admin/export")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </a>
          </div>

          {bulkFeedbackMsg && (
            <div className="rounded-xl border border-navy-200 bg-navy-50 px-4 py-3 text-sm font-medium text-navy-900">
              {bulkFeedbackMsg}
            </div>
          )}

          {visibleSelectedIds.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl border border-navy-200 bg-navy-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge tone="navy">{visibleSelectedIds.length} selected</Badge>
                  <span className="text-xs font-semibold text-navy-900">
                    Bulk Selection Action
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-xs font-medium text-slate-600 underline hover:text-navy-900"
                >
                  Clear selection
                </button>
              </div>
              <input
                type="text"
                placeholder="Optional rationale for all selected applicants..."
                value={bulkRationale}
                onChange={(e) => setBulkRationale(e.target.value)}
                disabled={bulkSubmitting}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={bulkSubmitting}
                  onClick={() => handleBulkSelection("SELECTED_PHYSICAL")}
                >
                  Select Physical (Max 50)
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  disabled={bulkSubmitting}
                  onClick={() => handleBulkSelection("SELECTED_ONLINE")}
                >
                  Assign Online Training
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={bulkSubmitting}
                  onClick={() => handleBulkSelection("WAITLISTED")}
                >
                  Waitlist
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={bulkSubmitting}
                  onClick={() => handleBulkSelection("NOT_SELECTED")}
                >
                  Reject (Not Selected)
                </Button>
              </div>
            </div>
          )}

          <div className="max-h-[65vh] overflow-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-surface-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all visible applicants"
                      checked={apps.length > 0 && visibleSelectedIds.length === apps.length}
                      onChange={toggleSelectAll}
                      className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-navy-500"
                    />
                  </th>
                  <th className="px-4 py-3">Ref</th>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Ward</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {apps.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${a.referenceNumber}`}
                        checked={selectedIds.includes(a.id)}
                        onChange={() => toggleSelectRow(a.id)}
                        className="h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-navy-500"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      {a.referenceNumber}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-navy-950">
                        {a.applicant.fullName}
                      </div>
                      <div className="text-xs text-slate-500">
                        {a.applicant.mobileNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      Ward {a.ward.wardNumber}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="navy">{a.currentStatus}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openApplicationDetail(a.id)}
                      >
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
                {apps.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-xs text-slate-500"
                    >
                      No matching applications found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
            <div className="text-xs text-slate-600">
              {appsTotal === 0
                ? "Showing 0 applicants"
                : `Showing ${(appsPage - 1) * appsPageSize + 1}–${Math.min(
                    appsPage * appsPageSize,
                    appsTotal
                  )} of ${appsTotal} applicants`}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs text-slate-600">
                <span>Rows:</span>
                <select
                  value={appsPageSize}
                  onChange={(e) => {
                    setAppsPageSize(Number(e.target.value));
                    setAppsPage(1);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-navy-900"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={appsPage <= 1}
                  onClick={() => setAppsPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="text-xs font-medium text-slate-700">
                  Page {appsPage} of {Math.max(1, Math.ceil(appsTotal / appsPageSize))}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={appsPage >= Math.ceil(appsTotal / appsPageSize)}
                  onClick={() =>
                    setAppsPage((p) =>
                      Math.min(Math.max(1, Math.ceil(appsTotal / appsPageSize)), p + 1)
                    )
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          </div>

          {selectedApp && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Review ${selectedApp.applicant.fullName}`}
              onClick={() => setSelectedApp(null)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl space-y-6"
              >
              <div className="sticky top-0 z-10 -mx-6 -mt-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-6 py-4">
                <div>
                  <p className="font-mono text-xs text-slate-500">
                    {selectedApp.referenceNumber}
                  </p>
                  <h3 className="text-lg font-bold text-navy-950">
                    {selectedApp.applicant.fullName}
                  </h3>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setSelectedApp(null)}
                >
                  Close
                </Button>
              </div>

              <div className="grid gap-4 text-xs sm:grid-cols-3">
                <div>
                  <span className="text-slate-500">Mobile:</span>{" "}
                  <span className="font-semibold">
                    {selectedApp.applicant.mobileNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Email:</span>{" "}
                  <span className="font-semibold">
                    {selectedApp.applicant.email}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Citizenship No:</span>{" "}
                  <span className="font-semibold">
                    {selectedApp.applicant.citizenshipNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Father&apos;s Name:</span>{" "}
                  <span className="font-semibold">
                    {selectedApp.applicant.fatherName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Mother&apos;s Name:</span>{" "}
                  <span className="font-semibold">
                    {selectedApp.applicant.motherName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Grandfather&apos;s Name:</span>{" "}
                  <span className="font-semibold">
                    {selectedApp.applicant.grandfatherName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Ward:</span>{" "}
                  <span className="font-semibold">
                    Ward {selectedApp.ward.wardNumber}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Highest Qualification:</span>{" "}
                  <span className="font-semibold">
                    {selectedApp.highestQualification ?? "N/A"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Occupation:</span>{" "}
                  <span className="font-semibold">
                    {selectedApp.currentStatusOrOccupation}
                  </span>
                </div>
              </div>

              <div>
                <p className="mb-1 text-xs font-bold uppercase text-slate-500">
                  Motivation Statement
                </p>
                <p className="rounded-xl bg-surface-50 p-3 text-sm text-slate-800">
                  {selectedApp.motivationStatement}
                </p>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <h4 className="text-sm font-bold text-navy-950">
                    Review Status & Notes
                  </h4>
                  <select
                    value={statusDraft}
                    onChange={(e) => setStatusDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    {[
                      "SUBMITTED",
                      "UNDER_REVIEW",
                      "SHORTLISTED",
                      "WAITLISTED",
                      "NOT_SELECTED",
                      "WITHDRAWN",
                    ].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={3}
                    placeholder="Internal notes..."
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                  />
                  <Button type="button" size="sm" onClick={handleSaveStatus}>
                    Save Review
                  </Button>
                </div>

                <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <h4 className="text-sm font-bold text-navy-950">
                    Evaluation Criteria
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label>
                      Motivation (0–30)
                      <input
                        type="number"
                        min={0}
                        max={30}
                        value={scores.motivation}
                        onChange={(e) =>
                          setScores({
                            ...scores,
                            motivation: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
                      />
                    </label>
                    <label>
                      Readiness (0–25)
                      <input
                        type="number"
                        min={0}
                        max={25}
                        value={scores.readiness}
                        onChange={(e) =>
                          setScores({
                            ...scores,
                            readiness: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
                      />
                    </label>
                    <label>
                      Skill Potential (0–25)
                      <input
                        type="number"
                        min={0}
                        max={25}
                        value={scores.application_potential}
                        onChange={(e) =>
                          setScores({
                            ...scores,
                            application_potential: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
                      />
                    </label>
                    <label>
                      Ward Rep (0–20)
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={scores.ward_representation}
                        onChange={(e) =>
                          setScores({
                            ...scores,
                            ward_representation: Number(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2 py-1"
                      />
                    </label>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleSaveEvaluation}
                  >
                    Save Evaluation
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-surface-50 p-4 space-y-3">
                <h4 className="text-sm font-bold text-navy-950">
                  Final Human-Approved Selection Decision
                </h4>
                <input
                  type="text"
                  placeholder="Optional decision rationale..."
                  value={selectionRationale}
                  onChange={(e) => setSelectionRationale(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => handleFinalSelection("SELECTED_PHYSICAL")}
                  >
                    Select Physical (Max 50)
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => handleFinalSelection("SELECTED_ONLINE")}
                  >
                    Assign Online Training
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleFinalSelection("WAITLISTED")}
                  >
                    Waitlist
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleFinalSelection("NOT_SELECTED")}
                  >
                    Not Selected
                  </Button>
                </div>
              </div>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "cohorts" && (
        <div className="grid gap-4 md:grid-cols-2">
          {cohorts.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2"
            >
              <div className="flex items-center justify-between">
                <Badge tone="navy">{c.pathway}</Badge>
                <Badge tone="amber">{c.status}</Badge>
              </div>
              <h3 className="text-base font-bold text-navy-950">{c.nameEn}</h3>
              <p className="text-xs text-slate-600">
                Enrolled: <span className="font-bold">{c._count.enrollments}</span>
                {c.capacity ? ` / ${c.capacity}` : " (Unlimited / Admin-approved)"}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === "settings" && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={settingsForm.registrationOpen}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  registrationOpen: e.target.checked,
                })
              }
            />
            <span>Public Registration Open</span>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Contact Email
              </label>
              <input
                type="email"
                placeholder="info@openskillnepal.com"
                value={settingsForm.contactEmail}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, contactEmail: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Contact Phone
              </label>
              <input
                type="text"
                placeholder="98XXXXXXXX"
                value={settingsForm.contactPhone}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, contactPhone: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Registration Start Date
              </label>
              <input
                type="date"
                value={settingsForm.registrationStart}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrationStart: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Registration End Date
              </label>
              <input
                type="date"
                value={settingsForm.registrationEnd}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    registrationEnd: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Programme Start Date (English)
              </label>
              <input
                type="text"
                placeholder="e.g., 2083 Mangsir 26"
                value={settingsForm.startDateEn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, startDateEn: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Programme End Date (English)
              </label>
              <input
                type="text"
                placeholder="e.g., 2083 Mangsir 27"
                value={settingsForm.endDateEn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, endDateEn: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Programme Start Date (Nepali)
              </label>
              <input
                type="text"
                placeholder="उदाहरण: २०८३ मंसिर २६"
                value={settingsForm.startDateNe}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, startDateNe: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Programme End Date (Nepali)
              </label>
              <input
                type="text"
                placeholder="उदाहरण: २०८३ मंसिर २७"
                value={settingsForm.endDateNe}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, endDateNe: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Venue (English)
              </label>
              <input
                type="text"
                placeholder="Urlabari Municipality"
                value={settingsForm.venueEn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, venueEn: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Venue (Nepali)
              </label>
              <input
                type="text"
                placeholder="उर्लाबारी नगरपालिकाको कार्यालय"
                value={settingsForm.venueNe}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, venueNe: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Participation Fee (English)
              </label>
              <input
                type="text"
                placeholder="Public Programme — Details announced upon selection"
                value={settingsForm.feeEn}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, feeEn: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Participation Fee (Nepali)
              </label>
              <input
                type="text"
                placeholder="सार्वजनिक कार्यक्रम — छनोट पश्चात् विवरण जानकारी गराइनेछ"
                value={settingsForm.feeNe}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, feeNe: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Eligibility (English)
              </label>
              <textarea
                rows={2}
                placeholder="Open to interested individuals residing in Wards 1–9 of Urlabari Municipality."
                value={settingsForm.eligibilityEn}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    eligibilityEn: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Eligibility (Nepali)
              </label>
              <textarea
                rows={2}
                placeholder="उर्लाबारी नगरपालिकाको वडा नं. १–९ का इच्छुक व्यक्तिहरूका लागि खुला।"
                value={settingsForm.eligibilityNe}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    eligibilityNe: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Per-Day Training Schedule Builder */}
          <div className="rounded-xl border border-slate-200 bg-surface-50 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-navy-950">
                  Per-Day Training Schedule (Pick Specific Days &amp; Times)
                </h4>
                <p className="text-xs text-slate-600">
                  Generate days from a date range, check/uncheck specific training days, and set each day&apos;s start and end time.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setSettingsForm({
                    ...settingsForm,
                    trainingSchedule: [
                      ...settingsForm.trainingSchedule,
                      {
                        date: new Date().toISOString().slice(0, 10),
                        labelEn: `Day ${settingsForm.trainingSchedule.length + 1}`,
                        labelNe: `दिन ${settingsForm.trainingSchedule.length + 1}`,
                        startTime: "10:00",
                        endTime: "16:00",
                        enabled: true,
                      },
                    ],
                  })
                }
              >
                + Add Specific Day
              </Button>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Range Start Date
                </label>
                <input
                  type="date"
                  value={settingsForm.scheduleRangeStart}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      scheduleRangeStart: e.target.value,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Range End Date
                </label>
                <input
                  type="date"
                  value={settingsForm.scheduleRangeEnd}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      scheduleRangeEnd: e.target.value,
                    })
                  }
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={handleGenerateScheduleDays}
              >
                Generate Days in Range
              </Button>
            </div>

            {settingsForm.trainingSchedule.length > 0 && (
              <div className="space-y-2">
                {settingsForm.trainingSchedule.map((day, idx) => (
                  <div
                    key={`${day.date}-${idx}`}
                    className="grid gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-12 sm:items-center"
                  >
                    <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={day.enabled}
                        onChange={(e) => {
                          const next = [...settingsForm.trainingSchedule];
                          next[idx] = { ...day, enabled: e.target.checked };
                          setSettingsForm({
                            ...settingsForm,
                            trainingSchedule: next,
                          });
                        }}
                      />
                      <span>Active</span>
                    </label>
                    <input
                      type="date"
                      value={day.date}
                      onChange={(e) => {
                        const next = [...settingsForm.trainingSchedule];
                        next[idx] = { ...day, date: e.target.value };
                        setSettingsForm({
                          ...settingsForm,
                          trainingSchedule: next,
                        });
                      }}
                      className="rounded border border-slate-300 px-2 py-1 text-xs sm:col-span-2"
                    />
                    <input
                      type="text"
                      placeholder="Label (EN)"
                      value={day.labelEn}
                      onChange={(e) => {
                        const next = [...settingsForm.trainingSchedule];
                        next[idx] = { ...day, labelEn: e.target.value };
                        setSettingsForm({
                          ...settingsForm,
                          trainingSchedule: next,
                        });
                      }}
                      className="rounded border border-slate-300 px-2 py-1 text-xs sm:col-span-2"
                    />
                    <input
                      type="text"
                      placeholder="Label (NE)"
                      value={day.labelNe}
                      onChange={(e) => {
                        const next = [...settingsForm.trainingSchedule];
                        next[idx] = { ...day, labelNe: e.target.value };
                        setSettingsForm({
                          ...settingsForm,
                          trainingSchedule: next,
                        });
                      }}
                      className="rounded border border-slate-300 px-2 py-1 text-xs sm:col-span-2"
                    />
                    <input
                      type="time"
                      value={day.startTime}
                      onChange={(e) => {
                        const next = [...settingsForm.trainingSchedule];
                        next[idx] = { ...day, startTime: e.target.value };
                        setSettingsForm({
                          ...settingsForm,
                          trainingSchedule: next,
                        });
                      }}
                      className="rounded border border-slate-300 px-2 py-1 text-xs sm:col-span-1"
                    />
                    <input
                      type="time"
                      value={day.endTime}
                      onChange={(e) => {
                        const next = [...settingsForm.trainingSchedule];
                        next[idx] = { ...day, endTime: e.target.value };
                        setSettingsForm({
                          ...settingsForm,
                          trainingSchedule: next,
                        });
                      }}
                      className="rounded border border-slate-300 px-2 py-1 text-xs sm:col-span-2"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const next = settingsForm.trainingSchedule.filter(
                          (_, i) => i !== idx
                        );
                        setSettingsForm({
                          ...settingsForm,
                          trainingSchedule: next,
                        });
                      }}
                      className="text-xs font-semibold text-rose-600 hover:underline sm:col-span-1"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <Button type="submit" size="md">
            Save Bilingual Settings
          </Button>
        </form>
      )}

      {tab === "audit" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-surface-50 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3 text-slate-500">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {log.admin?.fullName ?? "System"}
                  </td>
                  <td className="px-4 py-3 font-mono">{log.action}</td>
                  <td className="px-4 py-3">
                    {log.entityType} ({log.entityId})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
