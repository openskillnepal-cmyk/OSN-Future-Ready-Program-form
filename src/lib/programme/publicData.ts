import { getPrisma } from "@/lib/db/prisma";

export interface PublicProgrammeData {
  nameEn: string;
  nameNe: string;
  taglineEn: string;
  taglineNe: string;
  municipality: string;
  physicalCapacity: number;
  registrationOpen: boolean;
  contactEmail: string;
  contactPhone: string;
  datesEn: string;
  datesNe: string;
  venueEn: string;
  venueNe: string;
  feeEn: string;
  feeNe: string;
  eligibilityEn: string;
  eligibilityNe: string;
  wards: Array<{ wardNumber: number; nameEn: string; nameNe: string }>;
}

const DEFAULT_WARDS = Array.from({ length: 9 }, (_, i) => ({
  wardNumber: i + 1,
  nameEn: `Ward ${i + 1}`,
  nameNe: `à¤µà¤¡à¤¾ à¤¨à¤‚. ${i + 1}`,
}));

const FALLBACK_DATA: PublicProgrammeData = {
  nameEn: "OSN Future Ready Programme 2026",
  nameNe: "à¤“à¤à¤¸à¤à¤¨ à¤«à¥à¤¯à¥à¤šà¤° à¤°à¥‡à¤¡à¥€ à¤•à¤¾à¤°à¥à¤¯à¤•à¥à¤°à¤® à¥¨à¥¦à¥¨à¥¬",
  taglineEn: "Preparing Students to Build the Future with AI.",
  taglineNe: "à¤à¤†à¤ˆà¤®à¤¾à¤°à¥à¤«à¤¤ à¤­à¤µà¤¿à¤·à¥à¤¯ à¤¨à¤¿à¤°à¥à¤®à¤¾à¤£ à¤—à¤°à¥à¤¨ à¤µà¤¿à¤¦à¥à¤¯à¤¾à¤°à¥à¤¥à¥€à¤¹à¤°à¥‚à¤²à¤¾à¤ˆ à¤¤à¤¯à¤¾à¤° à¤ªà¤¾à¤°à¥à¤¦à¥ˆà¥¤",
  municipality: "Urlabari Municipality",
  physicalCapacity: 50,
  registrationOpen: true,
  contactEmail: "info@openskillnepal.com",
  contactPhone: "To be announced via official portal",
  datesEn: "To be announced",
  datesNe: "à¤šà¤¾à¤à¤¡à¥ˆ à¤˜à¥‹à¤·à¤£à¤¾ à¤—à¤°à¤¿à¤¨à¥‡à¤›",
  venueEn: "Urlabari Municipality (Venue to be announced)",
  venueNe: "à¤‰à¤°à¥à¤²à¤¾à¤¬à¤¾à¤°à¥€ à¤¨à¤—à¤°à¤ªà¤¾à¤²à¤¿à¤•à¤¾ (à¤¸à¥à¤¥à¤¾à¤¨ à¤šà¤¾à¤à¤¡à¥ˆ à¤˜à¥‹à¤·à¤£à¤¾ à¤—à¤°à¤¿à¤¨à¥‡à¤›)",
  feeEn: "Public Programme â€” Details announced upon selection",
  feeNe: "à¤¸à¤¾à¤°à¥à¤µà¤œà¤¨à¤¿à¤• à¤•à¤¾à¤°à¥à¤¯à¤•à¥à¤°à¤® â€” à¤›à¤¨à¥‹à¤Ÿ à¤ªà¤¶à¥à¤šà¤¾à¤¤à¥ à¤µà¤¿à¤µà¤°à¤£ à¤œà¤¾à¤¨à¤•à¤¾à¤°à¥€ à¤—à¤°à¤¾à¤‡à¤¨à¥‡à¤›",
  eligibilityEn:
    "Open to interested individuals residing in Wards 1â€“9 of Urlabari Municipality.",
  eligibilityNe:
    "à¤‰à¤°à¥à¤²à¤¾à¤¬à¤¾à¤°à¥€ à¤¨à¤—à¤°à¤ªà¤¾à¤²à¤¿à¤•à¤¾à¤•à¥‹ à¤µà¤¡à¤¾ à¤¨à¤‚. à¥§â€“à¥¯ à¤•à¤¾ à¤‡à¤šà¥à¤›à¥à¤• à¤µà¥à¤¯à¤•à¥à¤¤à¤¿à¤¹à¤°à¥‚à¤•à¤¾ à¤²à¤¾à¤—à¤¿ à¤–à¥à¤²à¤¾à¥¤",
  wards: DEFAULT_WARDS,
};

function readStringField(
  json: unknown,
  key: string,
  fallback: string
): string {
  if (json && typeof json === "object" && key in json) {
    const val = (json as Record<string, unknown>)[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val;
    }
  }
  return fallback;
}

/**
 * Loads active programme configuration and wards from PostgreSQL with safe fallback.
 */
export async function getPublicProgrammeData(): Promise<PublicProgrammeData> {
  if (!process.env.DATABASE_URL) {
    return FALLBACK_DATA;
  }

  try {
    const prisma = getPrisma();
    const programme = await prisma.programme.findFirst({
      where: { isActive: true },
      include: {
        settings: true,
        wards: { orderBy: { wardNumber: "asc" } },
      },
    });

    if (!programme) {
      return FALLBACK_DATA;
    }

    const enJson = programme.settings?.contentEnJson;
    const neJson = programme.settings?.contentNeJson;

    return {
      nameEn: programme.nameEn,
      nameNe: programme.nameNe,
      taglineEn: programme.taglineEn,
      taglineNe: programme.taglineNe,
      municipality: programme.municipality,
      physicalCapacity: programme.physicalCapacity,
      registrationOpen: programme.settings?.registrationOpen ?? true,
      contactEmail:
        programme.settings?.contactEmail ?? FALLBACK_DATA.contactEmail,
      contactPhone:
        programme.settings?.contactPhone ?? FALLBACK_DATA.contactPhone,
      datesEn: readStringField(enJson, "datesText", FALLBACK_DATA.datesEn),
      datesNe: readStringField(neJson, "datesText", FALLBACK_DATA.datesNe),
      venueEn: readStringField(enJson, "venueText", FALLBACK_DATA.venueEn),
      venueNe: readStringField(neJson, "venueText", FALLBACK_DATA.venueNe),
      feeEn: readStringField(enJson, "feeText", FALLBACK_DATA.feeEn),
      feeNe: readStringField(neJson, "feeText", FALLBACK_DATA.feeNe),
      eligibilityEn: readStringField(
        enJson,
        "eligibilityNotes",
        FALLBACK_DATA.eligibilityEn
      ),
      eligibilityNe: readStringField(
        neJson,
        "eligibilityNotes",
        FALLBACK_DATA.eligibilityNe
      ),
      wards:
        programme.wards.length > 0
          ? programme.wards.map((w) => ({
              wardNumber: w.wardNumber,
              nameEn: w.nameEn,
              nameNe: w.nameNe,
            }))
          : DEFAULT_WARDS,
    };
  } catch {
    return FALLBACK_DATA;
  }
}
