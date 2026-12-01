import { describe, expect, it } from "vitest";
import {
  applicationStatusLookupSchema,
  applicationSubmissionSchema,
  calculateAgeYears,
  normalizeNepalMobile,
} from "@/lib/validation/application";
import { generateReferenceNumber } from "@/lib/db/reference";
import { checkRateLimit } from "@/lib/rate-limit/memory";

describe("Application Validation & Security Unit Tests", () => {
  it("normalizes Nepal mobile numbers including +977 prefix", () => {
    expect(normalizeNepalMobile("+977-9841234567")).toBe("9841234567");
    expect(normalizeNepalMobile("98 0123 4567")).toBe("9801234567");
  });

  it("computes age accurately for minor threshold (<18)", () => {
    const refDate = new Date("2026-11-30T00:00:00Z");
    expect(calculateAgeYears(new Date("2008-12-01T00:00:00Z"), refDate)).toBe(17);
    expect(calculateAgeYears(new Date("2008-11-30T00:00:00Z"), refDate)).toBe(18);
  });

  it("accepts a valid adult application without gender field", () => {
    const res = applicationSubmissionSchema.safeParse({
      fullName: "Aarav Shrestha",
      dateOfBirth: "2002-04-10",
      mobileNumber: "9841000001",
      email: "aarav@example.com",
      citizenshipNumber: "12-01-75-00123",
      fatherName: "Bishnu Shrestha",
      motherName: "Sita Shrestha",
      grandfatherName: "Ram Shrestha",
      wardNumber: 4,
      municipality: "Urlabari Municipality",
      highestQualification: "BACHELOR",
      currentStatusOrOccupation: "Bachelor Student",
      motivationStatement:
        "I want to build practical AI micro-tools for local education.",
      aiExperienceLevel: "BEGINNER",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect("gender" in res.data).toBe(false);
    }
  });

  it("rejects application when email or citizenship/family fields are missing", () => {
    const res = applicationSubmissionSchema.safeParse({
      fullName: "Aarav Shrestha",
      dateOfBirth: "2002-04-10",
      mobileNumber: "9841000001",
      wardNumber: 4,
      municipality: "Urlabari Municipality",
      highestQualification: "BACHELOR",
      currentStatusOrOccupation: "Bachelor Student",
      motivationStatement:
        "I want to build practical AI micro-tools for local education.",
      aiExperienceLevel: "BEGINNER",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      const paths = res.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("email");
      expect(paths).toContain("citizenshipNumber");
      expect(paths).toContain("fatherName");
      expect(paths).toContain("motherName");
      expect(paths).toContain("grandfatherName");
    }
  });

  it("rejects minor (<18) application without guardian contact and consent", () => {
    const res = applicationSubmissionSchema.safeParse({
      fullName: "Sita Limbu",
      dateOfBirth: "2011-05-15",
      mobileNumber: "9841000002",
      email: "sita@example.com",
      citizenshipNumber: "N/A-MINOR",
      fatherName: "Hari Limbu",
      motherName: "Gita Limbu",
      grandfatherName: "Bir Limbu",
      wardNumber: 2,
      municipality: "Urlabari Municipality",
      highestQualification: "SEE",
      currentStatusOrOccupation: "Grade 10 Student",
      motivationStatement:
        "Interested in learning AI foundations and building micro-tools.",
      aiExperienceLevel: "NONE",
      guardianConsentGiven: false,
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      const paths = res.error.issues.map((i) => i.path.join("."));
      expect(paths).toContain("guardianName");
      expect(paths).toContain("guardianPhone");
      expect(paths).toContain("guardianConsentGiven");
    }
  });

  it("accepts minor (<18) application when guardian contact & consent are provided", () => {
    const res = applicationSubmissionSchema.safeParse({
      fullName: "Sita Limbu",
      dateOfBirth: "2011-05-15",
      mobileNumber: "9841000002",
      email: "sita@example.com",
      citizenshipNumber: "N/A-MINOR",
      fatherName: "Hari Limbu",
      motherName: "Gita Limbu",
      grandfatherName: "Bir Limbu",
      wardNumber: 2,
      municipality: "Urlabari Municipality",
      highestQualification: "SEE",
      currentStatusOrOccupation: "Grade 10 Student",
      motivationStatement:
        "Interested in learning AI foundations and building micro-tools.",
      aiExperienceLevel: "NONE",
      guardianName: "Hari Limbu",
      guardianPhone: "9851000002",
      guardianConsentGiven: true,
    });
    expect(res.success).toBe(true);
  });

  it("rejects out-of-range ward numbers (e.g. Ward 0 or Ward 10)", () => {
    const res = applicationSubmissionSchema.safeParse({
      fullName: "Test User",
      dateOfBirth: "2000-01-01",
      mobileNumber: "9841000003",
      wardNumber: 10,
      municipality: "Urlabari Municipality",
      currentStatusOrOccupation: "Student",
      motivationStatement: "Testing ward validation boundaries for Urlabari.",
      aiExperienceLevel: "NONE",
    });
    expect(res.success).toBe(false);
  });

  it("validates status lookup schema with Reference Number + Mobile Number", () => {
    const ok = applicationStatusLookupSchema.safeParse({
      referenceNumber: "osn-2026-ab12cd",
      mobileNumber: "9841000001",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.referenceNumber).toBe("OSN-2026-AB12CD");
    }

    const bad = applicationStatusLookupSchema.safeParse({
      referenceNumber: "INVALID",
      mobileNumber: "123",
    });
    expect(bad.success).toBe(false);
  });

  it("generates unique OSN-2026-XXXXXX reference numbers", () => {
    const refs = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const ref = generateReferenceNumber(2026);
      expect(ref).toMatch(/^OSN-2026-[A-Z0-9]{6}$/);
      refs.add(ref);
    }
    expect(refs.size).toBe(100);
  });

  it("enforces sliding-window rate limits", () => {
    const key = `unit-test-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });
});
