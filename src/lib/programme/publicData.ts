import { getPrisma } from "@/lib/db/prisma";

export interface PublicProgrammeData {
  nameEn: string;
  nameNe: string;
  taglineEn: string;
  taglineNe: string;
  municipality: string;
  physicalCapacity: number;
  registrationOpen: boolean;
  registrationStart: string | null;
  registrationEnd: string | null;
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
  nameNe: `वडा नं. ${i + 1}`,
}));

const FALLBACK_DATA: PublicProgrammeData = {
  nameEn: "OSN Future Ready Programme 2026",
  nameNe: "ओएसएन फ्युचर रेडी कार्यक्रम २०२६",
  taglineEn: "Preparing Students to Build the Future with AI.",
  taglineNe: "एआईमार्फत भविष्य निर्माण गर्न विद्यार्थीहरूलाई तयार पार्दै।",
  municipality: "Urlabari Municipality",
  physicalCapacity: 50,
  registrationOpen: true,
  registrationStart: null,
  registrationEnd: null,
  contactEmail: "info@openskillnepal.com",
  contactPhone: "To be announced via official portal",
  datesEn: "To be announced",
  datesNe: "चाँडै घोषणा गरिनेछ",
  venueEn: "Urlabari Municipality (Venue to be announced)",
  venueNe: "उर्लाबारी नगरपालिका (स्थान चाँडै घोषणा गरिनेछ)",
  feeEn: "Public Programme — Details announced upon selection",
  feeNe: "सार्वजनिक कार्यक्रम — छनोट पश्चात् विवरण जानकारी गराइनेछ",
  eligibilityEn:
    "Open to interested individuals residing in Wards 1–9 of Urlabari Municipality.",
  eligibilityNe:
    "उर्लाबारी नगरपालिकाको वडा नं. १–९ का इच्छुक व्यक्तिहरूका लागि खुला।",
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
      registrationStart: programme.settings?.registrationStart
        ? programme.settings.registrationStart.toISOString().slice(0, 10)
        : null,
      registrationEnd: programme.settings?.registrationEnd
        ? programme.settings.registrationEnd.toISOString().slice(0, 10)
        : null,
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
  } catch (err) {
    console.warn("Falling back to static public programme data:", err);
    return FALLBACK_DATA;
  }
}
