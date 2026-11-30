import type { SelectionOutcome } from "@prisma/client";
import { getPrisma } from "@/lib/db/prisma";
import { recordAuditLog } from "@/lib/audit/logger";

export class PhysicalCapacityExceededError extends Error {
  constructor(capacity: number) {
    super(
      `Physical training capacity of ${capacity} confirmed participants has been reached.`
    );
    this.name = "PhysicalCapacityExceededError";
  }
}

export class ApplicationNotFoundError extends Error {
  constructor() {
    super("Application not found.");
    this.name = "ApplicationNotFoundError";
  }
}

export class InvalidCohortError extends Error {
  constructor(message = "Selected cohort is invalid or incompatible with pathway.") {
    super(message);
    this.name = "InvalidCohortError";
  }
}

/**
 * Executes a human-approved selection decision inside a row-locked PostgreSQL transaction.
 * Guarantees that SELECTED_PHYSICAL never exceeds Programme.physicalCapacity (50) under concurrency.
 */
export async function applySelectionDecision(params: {
  applicationId: string;
  decision: SelectionOutcome;
  adminId: string;
  cohortId?: string;
  rationale?: string;
  ipAddress?: string;
}) {
  const prisma = getPrisma();

  return prisma.$transaction(async (tx) => {
    const application = await tx.application.findUnique({
      where: { id: params.applicationId },
      include: { selectionDecision: true },
    });

    if (!application) {
      throw new ApplicationNotFoundError();
    }

    // Acquire exclusive row-level lock on the Programme row to serialize concurrent capacity checks.
    const lockedProgrammes = await tx.$queryRaw<
      Array<{ id: string; physicalCapacity: number }>
    >`SELECT id, "physicalCapacity" FROM "Programme" WHERE id = ${application.programmeId} FOR UPDATE`;

    const programme = lockedProgrammes[0];
    if (!programme) {
      throw new Error("Programme record not found.");
    }

    const alreadyPhysical =
      application.selectionDecision?.decision === "SELECTED_PHYSICAL" &&
      application.selectionDecision.isFinal;

    if (params.decision === "SELECTED_PHYSICAL" && !alreadyPhysical) {
      const currentPhysicalCount = await tx.selectionDecision.count({
        where: {
          application: { programmeId: programme.id },
          decision: "SELECTED_PHYSICAL",
          isFinal: true,
        },
      });

      if (currentPhysicalCount >= programme.physicalCapacity) {
        throw new PhysicalCapacityExceededError(programme.physicalCapacity);
      }
    }

    const previousStatus = application.currentStatus;

    const selection = await tx.selectionDecision.upsert({
      where: { applicationId: application.id },
      update: {
        decision: params.decision,
        decidedByAdminId: params.adminId,
        decidedAt: new Date(),
        rationale: params.rationale ?? null,
        isFinal: true,
      },
      create: {
        applicationId: application.id,
        decision: params.decision,
        decidedByAdminId: params.adminId,
        rationale: params.rationale ?? null,
        isFinal: true,
      },
    });

    const updatedApp = await tx.application.update({
      where: { id: application.id },
      data: { currentStatus: params.decision },
    });

    if (previousStatus !== params.decision) {
      await tx.applicationStatusHistory.create({
        data: {
          applicationId: application.id,
          fromStatus: previousStatus,
          toStatus: params.decision,
          reason: params.rationale ?? `Selection decision: ${params.decision}`,
          changedByAdminId: params.adminId,
        },
      });
    }

    // Sync cohort enrollment cleanly when selected for Physical or Online pathway
    await tx.cohortEnrollment.deleteMany({
      where: { applicationId: application.id },
    });

    if (
      params.decision === "SELECTED_PHYSICAL" ||
      params.decision === "SELECTED_ONLINE"
    ) {
      const targetPathway =
        params.decision === "SELECTED_PHYSICAL" ? "PHYSICAL" : "ONLINE";
      const cohort = params.cohortId
        ? await tx.trainingCohort.findFirst({
            where: {
              id: params.cohortId,
              programmeId: programme.id,
              pathway: targetPathway,
            },
          })
        : await tx.trainingCohort.findFirst({
            where: {
              programmeId: programme.id,
              pathway: targetPathway,
            },
          });

      if (params.cohortId && !cohort) {
        throw new InvalidCohortError();
      }

      if (cohort) {
        await tx.cohortEnrollment.create({
          data: {
            cohortId: cohort.id,
            applicationId: application.id,
            assignedByAdminId: params.adminId,
          },
        });
      }
    }

    await recordAuditLog(tx, {
      adminId: params.adminId,
      action: "SELECTION_DECISION_APPLIED",
      entityType: "Application",
      entityId: application.id,
      metadata: {
        referenceNumber: application.referenceNumber,
        previousStatus,
        decision: params.decision,
      },
      ipAddress: params.ipAddress,
    });

    return { selection, application: updatedApp };
  });
}
