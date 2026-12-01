import { config as loadEnv } from "dotenv";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

loadEnv({ path: ".env.local" });
loadEnv();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
const prisma = new PrismaClient({
  adapter: new PrismaPg(pool),
});

async function main() {
  const programme = await prisma.programme.upsert({
    where: { slug: "osn-future-ready-2026" },
    update: {},
    create: {
      slug: "osn-future-ready-2026",
      nameEn: "OSN Future Ready Programme 2026",
      nameNe: "à¤“à¤à¤¸à¤à¤¨ à¤«à¥à¤¯à¥à¤šà¤° à¤°à¥‡à¤¡à¥€ à¤•à¤¾à¤°à¥à¤¯à¤•à¥à¤°à¤® à¥¨à¥¦à¥¨à¥¬",
      taglineEn: "Preparing Students to Build the Future with AI.",
      taglineNe: "à¤à¤†à¤ˆà¤®à¤¾à¤°à¥à¤«à¤¤ à¤­à¤µà¤¿à¤·à¥à¤¯ à¤¨à¤¿à¤°à¥à¤®à¤¾à¤£ à¤—à¤°à¥à¤¨ à¤µà¤¿à¤¦à¥à¤¯à¤¾à¤°à¥à¤¥à¥€à¤¹à¤°à¥‚à¤²à¤¾à¤ˆ à¤¤à¤¯à¤¾à¤° à¤ªà¤¾à¤°à¥à¤¦à¥ˆà¥¤",
      municipality: "Urlabari Municipality",
      physicalCapacity: 50,
      isActive: true,
    },
  });

  for (let wardNumber = 1; wardNumber <= 9; wardNumber++) {
    await prisma.ward.upsert({
      where: {
        programmeId_wardNumber: {
          programmeId: programme.id,
          wardNumber,
        },
      },
      update: {},
      create: {
        programmeId: programme.id,
        wardNumber,
        nameEn: `Ward ${wardNumber}`,
        nameNe: `à¤µà¤¡à¤¾ à¤¨à¤‚. ${wardNumber}`,
      },
    });
  }

  await prisma.programmeSettings.upsert({
    where: { programmeId: programme.id },
    update: {},
    create: {
      programmeId: programme.id,
      registrationOpen: true,
      contactEmail: "info@openskillnepal.com",
      contactPhone: "To be announced via official portal",
      contentEnJson: {
        datesText: "To be announced",
        venueText: "Urlabari Municipality (Venue to be announced)",
        feeText: "Public Programme â€” Details announced upon selection",
        eligibilityNotes:
          "Open to interested individuals residing in Wards 1â€“9 of Urlabari Municipality.",
      },
      contentNeJson: {
        datesText: "à¤šà¤¾à¤à¤¡à¥ˆ à¤˜à¥‹à¤·à¤£à¤¾ à¤—à¤°à¤¿à¤¨à¥‡à¤›",
        venueText: "à¤‰à¤°à¥à¤²à¤¾à¤¬à¤¾à¤°à¥€ à¤¨à¤—à¤°à¤ªà¤¾à¤²à¤¿à¤•à¤¾ (à¤¸à¥à¤¥à¤¾à¤¨ à¤šà¤¾à¤à¤¡à¥ˆ à¤˜à¥‹à¤·à¤£à¤¾ à¤—à¤°à¤¿à¤¨à¥‡à¤›)",
        feeText: "à¤¸à¤¾à¤°à¥à¤µà¤œà¤¨à¤¿à¤• à¤•à¤¾à¤°à¥à¤¯à¤•à¥à¤°à¤® â€” à¤›à¤¨à¥‹à¤Ÿ à¤ªà¤¶à¥à¤šà¤¾à¤¤à¥ à¤µà¤¿à¤µà¤°à¤£ à¤œà¤¾à¤¨à¤•à¤¾à¤°à¥€ à¤—à¤°à¤¾à¤‡à¤¨à¥‡à¤›",
        eligibilityNotes:
          "à¤‰à¤°à¥à¤²à¤¾à¤¬à¤¾à¤°à¥€ à¤¨à¤—à¤°à¤ªà¤¾à¤²à¤¿à¤•à¤¾à¤•à¥‹ à¤µà¤¡à¤¾ à¤¨à¤‚. à¥§â€“à¥¯ à¤•à¤¾ à¤‡à¤šà¥à¤›à¥à¤• à¤µà¥à¤¯à¤•à¥à¤¤à¤¿à¤¹à¤°à¥‚à¤•à¤¾ à¤²à¤¾à¤—à¤¿ à¤–à¥à¤²à¤¾à¥¤",
      },
      evaluationCriteriaJson: [
        {
          key: "motivation",
          labelEn: "Motivation and interest in AI",
          labelNe: "à¤à¤†à¤ˆà¤ªà¥à¤°à¤¤à¤¿ à¤‰à¤¤à¥à¤ªà¥à¤°à¥‡à¤°à¤£à¤¾ à¤° à¤°à¥à¤šà¤¿",
          maxScore: 30,
        },
        {
          key: "readiness",
          labelEn: "Learning readiness",
          labelNe: "à¤¸à¤¿à¤•à¥à¤¨à¥‡ à¤¤à¤¤à¥à¤ªà¤°à¤¤à¤¾",
          maxScore: 25,
        },
        {
          key: "application_potential",
          labelEn: "Potential to apply acquired skills",
          labelNe: "à¤ªà¥à¤°à¤¾à¤ªà¥à¤¤ à¤¸à¥€à¤ª à¤ªà¥à¤°à¤¯à¥‹à¤— à¤—à¤°à¥à¤¨à¥‡ à¤¸à¤®à¥à¤­à¤¾à¤µà¤¨à¤¾",
          maxScore: 25,
        },
        {
          key: "ward_representation",
          labelEn: "Ward representation",
          labelNe: "à¤µà¤¡à¤¾à¤—à¤¤ à¤ªà¥à¤°à¤¤à¤¿à¤¨à¤¿à¤§à¤¿à¤¤à¥à¤µ",
          maxScore: 20,
        },
      ],
    },
  });

  const existingPhysical = await prisma.trainingCohort.findFirst({
    where: { programmeId: programme.id, pathway: "PHYSICAL" },
  });
  if (!existingPhysical) {
    await prisma.trainingCohort.create({
      data: {
        programmeId: programme.id,
        nameEn: "Urlabari Physical Training Cohort 2026",
        nameNe: "à¤‰à¤°à¥à¤²à¤¾à¤¬à¤¾à¤°à¥€ à¤ªà¥à¤°à¤¤à¥à¤¯à¤•à¥à¤· à¤¤à¤¾à¤²à¤¿à¤® à¤•à¥‹à¤¹à¥‹à¤°à¥à¤Ÿ à¥¨à¥¦à¥¨à¥¬",
        pathway: "PHYSICAL",
        capacity: 50,
        status: "PLANNED",
      },
    });
  }

  const existingOnline = await prisma.trainingCohort.findFirst({
    where: { programmeId: programme.id, pathway: "ONLINE" },
  });
  if (!existingOnline) {
    await prisma.trainingCohort.create({
      data: {
        programmeId: programme.id,
        nameEn: "OSN Online Training Pathway 2026",
        nameNe: "à¤“à¤à¤¸à¤à¤¨ à¤…à¤¨à¤²à¤¾à¤‡à¤¨ à¤¤à¤¾à¤²à¤¿à¤® à¤®à¤¾à¤°à¥à¤— à¥¨à¥¦à¥¨à¥¬",
        pathway: "ONLINE",
        capacity: null,
        status: "PLANNED",
      },
    });
  }

  const roles: Array<{
    name: "SUPER_ADMIN" | "REVIEWER" | "COORDINATOR";
    permissions: string[];
  }> = [
    {
      name: "SUPER_ADMIN",
      permissions: [
        "applications:read",
        "applications:write",
        "applications:export",
        "evaluations:write",
        "selection:approve",
        "cohorts:manage",
        "settings:manage",
        "audit:read",
        "admins:manage",
        "inbox:read",
        "inbox:send",
      ],
    },
    {
      name: "COORDINATOR",
      permissions: [
        "applications:read",
        "applications:write",
        "applications:export",
        "evaluations:write",
        "selection:approve",
        "cohorts:manage",
        "inbox:read",
        "inbox:send",
      ],
    },
    {
      name: "REVIEWER",
      permissions: ["applications:read", "evaluations:write"],
    },
  ];

  for (const role of roles) {
    await prisma.adminRole.upsert({
      where: { name: role.name },
      update: { permissionsJson: role.permissions },
      create: {
        name: role.name,
        permissionsJson: role.permissions,
      },
    });
  }

  const emailAccounts = [
    {
      address: "info@openskillnepal.com",
      displayName: "Open Skill Nepal Info",
      canSend: true,
      canReceive: true,
      allowedRoleNames: ["SUPER_ADMIN", "COORDINATOR"],
    },
    {
      address: "support@openskillnepal.com",
      displayName: "Open Skill Nepal Support",
      canSend: true,
      canReceive: true,
      allowedRoleNames: ["SUPER_ADMIN", "COORDINATOR"],
    },
    {
      address: "admin@openskillnepal.com",
      displayName: "Open Skill Nepal Admin",
      canSend: true,
      canReceive: true,
      allowedRoleNames: ["SUPER_ADMIN"],
    },
    {
      address: "noreply@openskillnepal.com",
      displayName: "Open Skill Nepal Notifications",
      canSend: true,
      canReceive: true,
      allowedRoleNames: ["SUPER_ADMIN"],
    },
    {
      address: "dmarc@openskillnepal.com",
      displayName: "Open Skill Nepal DMARC Reports",
      canSend: false,
      canReceive: true,
      allowedRoleNames: ["SUPER_ADMIN"],
    },
  ];

  for (const acct of emailAccounts) {
    await prisma.emailAccount.upsert({
      where: { address: acct.address },
      update: {
        displayName: acct.displayName,
        canSend: acct.canSend,
        canReceive: acct.canReceive,
        allowedRoleNames: acct.allowedRoleNames,
        isActive: true,
      },
      create: {
        address: acct.address,
        displayName: acct.displayName,
        canSend: acct.canSend,
        canReceive: acct.canReceive,
        allowedRoleNames: acct.allowedRoleNames,
        isActive: true,
      },
    });
  }

  console.log("Seeded OSN Future Ready Programme 2026 successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
