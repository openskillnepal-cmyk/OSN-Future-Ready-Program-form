import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPrisma } from "@/lib/db/prisma";
import { recordAuditLog } from "@/lib/audit/logger";

function csvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  const auth = await requireAdmin("applications:export");
  if (auth.errorResponse) return auth.errorResponse;

  const prisma = getPrisma();
  const rows = await prisma.application.findMany({
    orderBy: { submittedAt: "desc" },
    include: {
      applicant: true,
      ward: true,
      selectionDecision: true,
    },
  });

  await recordAuditLog(prisma, {
    adminId: auth.admin.id,
    action: "APPLICATIONS_EXPORTED_CSV",
    entityType: "Application",
    entityId: "bulk",
    metadata: { rowCount: rows.length },
  });

  const header = [
    "ReferenceNumber",
    "FullName",
    "MobileNumber",
    "Email",
    "CitizenshipNumber",
    "FatherName",
    "MotherName",
    "GrandfatherName",
    "Ward",
    "Municipality",
    "HighestQualification",
    "StatusOrOccupation",
    "Institution",
    "AIExperience",
    "PreferredPathway",
    "CurrentStatus",
    "SelectionDecision",
    "GuardianConsent",
    "SubmittedAt",
  ]
    .map(csvCell)
    .join(",");

  const body = rows.map((r) =>
    [
      r.referenceNumber,
      r.applicant.fullName,
      r.applicant.mobileNumber,
      r.applicant.email,
      r.applicant.citizenshipNumber,
      r.applicant.fatherName,
      r.applicant.motherName,
      r.applicant.grandfatherName,
      r.ward.wardNumber,
      r.municipality,
      r.highestQualification ?? "",
      r.currentStatusOrOccupation,
      r.institutionOrOrg ?? "",
      r.aiExperienceLevel,
      r.preferredPathway ?? "",
      r.currentStatus,
      r.selectionDecision?.decision ?? "",
      r.applicant.guardianConsentGiven ? "Yes" : "No",
      r.submittedAt.toISOString(),
    ]
      .map(csvCell)
      .join(",")
  );

  const csv = [header, ...body].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="osn-2026-applications.csv"`,
    },
  });
}
