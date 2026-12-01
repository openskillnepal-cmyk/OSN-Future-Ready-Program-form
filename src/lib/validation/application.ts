import { z } from "zod";

/**
 * Normalizes Nepal mobile numbers to a canonical 10-digit string (e.g., 98XXXXXXXX or 97XXXXXXXX).
 */
export function normalizeNepalMobile(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("977") && digits.length === 13) {
    return digits.slice(3);
  }
  return digits;
}

/**
 * Computes age in full years on a given reference date.
 */
export function calculateAgeYears(
  dateOfBirth: Date,
  referenceDate: Date = new Date()
): number {
  let age = referenceDate.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  const monthDiff = referenceDate.getUTCMonth() - dateOfBirth.getUTCMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && referenceDate.getUTCDate() < dateOfBirth.getUTCDate())
  ) {
    age -= 1;
  }
  return age;
}

const mobileSchema = z
  .string()
  .trim()
  .transform(normalizeNepalMobile)
  .refine((val) => /^9[678]\d{8}$/.test(val), {
    message:
      "Enter a valid 10-digit Nepal mobile number (e.g., 98XXXXXXXX).",
  });

export const HIGHEST_QUALIFICATION_VALUES = [
  "SEE",
  "PLUS_TWO",
  "DIPLOMA",
  "BACHELOR",
  "MASTER",
  "PHD",
  "OTHER",
] as const;

export type HighestQualification = (typeof HIGHEST_QUALIFICATION_VALUES)[number];

export const applicationSubmissionSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required.").max(120),
    dateOfBirth: z
      .string()
      .refine((val) => !Number.isNaN(Date.parse(val)), {
        message: "Valid date of birth is required.",
      })
      .transform((val) => new Date(val))
      .refine((d) => d < new Date(), {
        message: "Date of birth must be in the past.",
      }),
    mobileNumber: mobileSchema,
    email: z
      .string()
      .trim()
      .min(1, "Email address is required.")
      .email("Enter a valid email address."),
    citizenshipNumber: z
      .string()
      .trim()
      .min(3, "Citizenship number is required.")
      .max(50),
    fatherName: z
      .string()
      .trim()
      .min(2, "Father's name is required.")
      .max(120),
    motherName: z
      .string()
      .trim()
      .min(2, "Mother's name is required.")
      .max(120),
    grandfatherName: z
      .string()
      .trim()
      .min(2, "Grandfather's name is required.")
      .max(120),
    wardNumber: z.coerce
      .number()
      .int()
      .min(1, "Ward must be between 1 and 9.")
      .max(9, "Ward must be between 1 and 9."),
    municipality: z
      .string()
      .trim()
      .min(2, "Municipality is required.")
      .max(120)
      .default("Urlabari Municipality"),
    institutionOrOrg: z
      .string()
      .trim()
      .max(160)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    highestQualification: z.enum(HIGHEST_QUALIFICATION_VALUES),
    currentStatusOrOccupation: z
      .string()
      .trim()
      .min(2, "Current educational or professional status is required.")
      .max(120),
    motivationStatement: z
      .string()
      .trim()
      .min(20, "Please share at least 20 characters about your motivation.")
      .max(2000),
    aiExperienceLevel: z.enum(["NONE", "BEGINNER", "INTERMEDIATE", "ADVANCED"]),
    aiExperienceDetails: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    preferredPathway: z.enum(["PHYSICAL", "ONLINE"]).optional(),
    guardianName: z
      .string()
      .trim()
      .max(120)
      .optional()
      .or(z.literal("").transform(() => undefined)),
    guardianPhone: z
      .string()
      .trim()
      .optional()
      .or(z.literal("").transform(() => undefined)),
    guardianConsentGiven: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    const age = calculateAgeYears(data.dateOfBirth);
    if (age < 18) {
      if (!data.guardianName || data.guardianName.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["guardianName"],
          message:
            "Guardian full name is required for applicants under 18 years.",
        });
      }
      const normalizedGuardianPhone = data.guardianPhone
        ? normalizeNepalMobile(data.guardianPhone)
        : "";
      if (!/^9[678]\d{8}$/.test(normalizedGuardianPhone)) {
        ctx.addIssue({
          code: "custom",
          path: ["guardianPhone"],
          message:
            "Valid guardian mobile number is required for applicants under 18 years.",
        });
      }
      if (!data.guardianConsentGiven) {
        ctx.addIssue({
          code: "custom",
          path: ["guardianConsentGiven"],
          message:
            "Guardian consent is mandatory for applicants under 18 years.",
        });
      }
    }
  });

export type ApplicationSubmissionInput = z.infer<
  typeof applicationSubmissionSchema
>;

export const applicationStatusLookupSchema = z.object({
  referenceNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^OSN-2026-[A-Z0-9]{6}$/, "Enter a valid reference number (e.g., OSN-2026-AB12CD)."),
  mobileNumber: mobileSchema,
});

export type ApplicationStatusLookupInput = z.infer<
  typeof applicationStatusLookupSchema
>;
