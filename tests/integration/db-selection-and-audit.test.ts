import { config as loadEnv } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getPrisma } from "@/lib/db/prisma";
import {
  InvalidCohortError,
  PhysicalCapacityExceededError,
  applySelectionDecision,
} from "@/lib/selection/service";

loadEnv({ path: ".env.test.local", override: true });

describe("Database Selection, Concurrency (Max 50), Online Cohort & Audit Tests", () => {
  const createdAppIds: string[] = [];
  const createdApplicantIds: string[] = [];
  let testAdminId = "";
  let programmeId = "";
  let wardId = "";
  let physicalCohortId = "";

  beforeAll(async () => {
    const prisma = getPrisma();
    const programme = await prisma.programme.findFirstOrThrow({
      where: { isActive: true },
    });
    programmeId = programme.id;

    const ward = await prisma.ward.findFirstOrThrow({
      where: { programmeId, wardNumber: 1 },
    });
    wardId = ward.id;

    const physicalCohort = await prisma.trainingCohort.findFirstOrThrow({
      where: { programmeId, pathway: "PHYSICAL" },
    });
    physicalCohortId = physicalCohort.id;

    const role = await prisma.adminRole.findUniqueOrThrow({
      where: { name: "SUPER_ADMIN" },
    });

    const admin = await prisma.administrator.upsert({
      where: { email: "test-selection-admin@openskillnepal.com" },
      update: { isActive: true },
      create: {
        cognitoSub: "test-selection-admin-sub",
        email: "test-selection-admin@openskillnepal.com",
        fullName: "Test Selection Admin",
        roleId: role.id,
        isActive: true,
      },
    });
    testAdminId = admin.id;

    // Reset any prior test selections and synthetic test records in batched queries
    const testMobiles = Array.from(
      { length: 55 },
      (_, idx) => `9899000${String(idx + 1).padStart(3, "0")}`
    );

    await prisma.$transaction(async (tx) => {
      await tx.cohortEnrollment.deleteMany({});
      await tx.selectionDecision.deleteMany({});
      await tx.application.deleteMany({
        where: { applicant: { mobileNumber: { in: testMobiles } } },
      });
      await tx.applicant.deleteMany({
        where: { mobileNumber: { in: testMobiles } },
      });

      await tx.applicant.createMany({
        data: testMobiles.map((mobile, idx) => ({
          fullName: `Test Candidate ${idx + 1}`,
          dateOfBirth: new Date("2003-01-15"),
          mobileNumber: mobile,
          email: `candidate${idx + 1}@example.com`,
          citizenshipNumber: `CIT-TEST-${idx + 1}`,
          fatherName: `Father ${idx + 1}`,
          motherName: `Mother ${idx + 1}`,
          grandfatherName: `Grandfather ${idx + 1}`,
        })),
      });

      const insertedApplicants = await tx.applicant.findMany({
        where: { mobileNumber: { in: testMobiles } },
        orderBy: { mobileNumber: "asc" },
        select: { id: true, mobileNumber: true },
      });

      for (const a of insertedApplicants) {
        createdApplicantIds.push(a.id);
      }

      await tx.application.createMany({
        data: insertedApplicants.map((a, idx) => ({
          referenceNumber: `OSN-2026-TST${String(idx + 1).padStart(3, "0")}`,
          programmeId,
          applicantId: a.id,
          wardId,
          municipality: "Urlabari Municipality",
          highestQualification: "BACHELOR",
          currentStatusOrOccupation: "Student",
          motivationStatement:
            "Synthetic test candidate for 50-seat concurrency verification.",
          aiExperienceLevel: "BEGINNER",
          currentStatus: "SUBMITTED",
        })),
      });

      const insertedApps = await tx.application.findMany({
        where: { applicantId: { in: createdApplicantIds } },
        orderBy: { referenceNumber: "asc" },
        select: { id: true },
      });

      for (const app of insertedApps) {
        createdAppIds.push(app.id);
      }
    });
  });

  afterAll(async () => {
    const prisma = getPrisma();
    await prisma.cohortEnrollment.deleteMany({
      where: { applicationId: { in: createdAppIds } },
    });
    await prisma.selectionDecision.deleteMany({
      where: { applicationId: { in: createdAppIds } },
    });
    await prisma.application.deleteMany({
      where: { id: { in: createdAppIds } },
    });
    await prisma.applicant.deleteMany({
      where: { id: { in: createdApplicantIds } },
    });
    await prisma.auditLog.deleteMany({
      where: { adminId: testAdminId },
    });
    await prisma.administrator.deleteMany({
      where: { id: testAdminId },
    });
  });

  it("enforces max 50 physical selections even under concurrent approvals", async () => {
    const prisma = getPrisma();

    // Seed first 48 confirmed physical seats in batch, then test concurrent lock on seats 49-50
    const first48Ids = createdAppIds.slice(0, 48);
    await prisma.selectionDecision.createMany({
      data: first48Ids.map((id) => ({
        applicationId: id,
        decision: "SELECTED_PHYSICAL",
        decidedByAdminId: testAdminId,
        isFinal: true,
      })),
    });
    await prisma.application.updateMany({
      where: { id: { in: first48Ids } },
      data: { currentStatus: "SELECTED_PHYSICAL" },
    });

    // Fire 5 concurrent physical selection requests for the remaining 2 seats
    const concurrentResults = await Promise.allSettled(
      createdAppIds.slice(48, 53).map((appId) =>
        applySelectionDecision({
          applicationId: appId,
          decision: "SELECTED_PHYSICAL",
          adminId: testAdminId,
        })
      )
    );

    const fulfilled = concurrentResults.filter(
      (r) => r.status === "fulfilled"
    );
    const rejected = concurrentResults.filter(
      (r) => r.status === "rejected"
    );

    expect(fulfilled).toHaveLength(2);
    expect(rejected).toHaveLength(3);
    for (const r of rejected) {
      expect(r.reason).toBeInstanceOf(PhysicalCapacityExceededError);
    }

    // 51st sequential attempt must also fail
    await expect(
      applySelectionDecision({
        applicationId: createdAppIds[53]!,
        decision: "SELECTED_PHYSICAL",
        adminId: testAdminId,
      })
    ).rejects.toBeInstanceOf(PhysicalCapacityExceededError);

    const finalPhysicalCount = await prisma.selectionDecision.count({
      where: {
        application: { programmeId },
        decision: "SELECTED_PHYSICAL",
        isFinal: true,
      },
    });
    expect(finalPhysicalCount).toBe(50);
  });

  it("requires explicit admin approval for online training and rejects invalid cohortId", async () => {
    const prisma = getPrisma();
    const onlineCandidateId = createdAppIds[53]!;

    // Remaining applicant is NOT automatically assigned to online training
    const before = await prisma.application.findUniqueOrThrow({
      where: { id: onlineCandidateId },
    });
    expect(before.currentStatus).toBe("SUBMITTED");

    // Passing a PHYSICAL cohortId when assigning SELECTED_ONLINE must fail
    await expect(
      applySelectionDecision({
        applicationId: onlineCandidateId,
        decision: "SELECTED_ONLINE",
        adminId: testAdminId,
        cohortId: physicalCohortId,
      })
    ).rejects.toBeInstanceOf(InvalidCohortError);

    // Explicit online assignment succeeds and enrolls in ONLINE cohort
    const onlineRes = await applySelectionDecision({
      applicationId: onlineCandidateId,
      decision: "SELECTED_ONLINE",
      adminId: testAdminId,
      rationale: "Approved for online training pathway.",
    });
    expect(onlineRes.selection.decision).toBe("SELECTED_ONLINE");

    const enrollment = await prisma.cohortEnrollment.findFirst({
      where: { applicationId: onlineCandidateId },
      include: { cohort: true },
    });
    expect(enrollment?.cohort.pathway).toBe("ONLINE");

    // AuditLog recorded selections (2 concurrent physical + 1 online = 3)
    const auditCount = await prisma.auditLog.count({
      where: {
        adminId: testAdminId,
        action: "SELECTION_DECISION_APPLIED",
      },
    });
    expect(auditCount).toBe(3);
  });
});
