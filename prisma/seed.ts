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
      nameNe: "ओएसएन फ्युचर रेडी कार्यक्रम २०२६",
      taglineEn: "Preparing Students to Build the Future with AI.",
      taglineNe: "एआईमार्फत भविष्य निर्माण गर्न विद्यार्थीहरूलाई तयार पार्दै।",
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
        nameNe: `वडा नं. ${wardNumber}`,
      },
    });
  }

  await prisma.programmeSettings.upsert({
    where: { programmeId: programme.id },
    update: {},
    create: {
      programmeId: programme.id,
      registrationOpen: true,
      contactEmail: "info@palpalai.com",
      contactPhone: "To be announced via official portal",
      contentEnJson: {
        datesText: "To be announced",
        venueText: "Urlabari Municipality (Venue to be announced)",
        feeText: "Public Programme — Details announced upon selection",
        eligibilityNotes:
          "Open to interested individuals residing in Wards 1–9 of Urlabari Municipality.",
      },
      contentNeJson: {
        datesText: "चाँडै घोषणा गरिनेछ",
        venueText: "उर्लाबारी नगरपालिका (स्थान चाँडै घोषणा गरिनेछ)",
        feeText: "सार्वजनिक कार्यक्रम — छनोट पश्चात् विवरण जानकारी गराइनेछ",
        eligibilityNotes:
          "उर्लाबारी नगरपालिकाको वडा नं. १–९ का इच्छुक व्यक्तिहरूका लागि खुला।",
      },
      evaluationCriteriaJson: [
        {
          key: "motivation",
          labelEn: "Motivation and interest in AI",
          labelNe: "एआईप्रति उत्प्रेरणा र रुचि",
          maxScore: 30,
        },
        {
          key: "readiness",
          labelEn: "Learning readiness",
          labelNe: "सिक्ने तत्परता",
          maxScore: 25,
        },
        {
          key: "application_potential",
          labelEn: "Potential to apply acquired skills",
          labelNe: "प्राप्त सीप प्रयोग गर्ने सम्भावना",
          maxScore: 25,
        },
        {
          key: "ward_representation",
          labelEn: "Ward representation",
          labelNe: "वडागत प्रतिनिधित्व",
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
        nameNe: "उर्लाबारी प्रत्यक्ष तालिम कोहोर्ट २०२६",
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
        nameNe: "ओएसएन अनलाइन तालिम मार्ग २०२६",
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
