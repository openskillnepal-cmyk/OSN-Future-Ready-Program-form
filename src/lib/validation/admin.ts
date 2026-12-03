import { z } from "zod";

export const adminStatusUpdateSchema = z.object({
  status: z.enum([
    "SUBMITTED",
    "UNDER_REVIEW",
    "SHORTLISTED",
    "WAITLISTED",
    "NOT_SELECTED",
    "WITHDRAWN",
  ]),
  reason: z.string().trim().max(500).optional(),
  internalNotes: z.string().trim().max(2000).optional(),
});

export const adminEvaluationSchema = z.object({
  criteriaScores: z.record(z.string(), z.number().min(0).max(100)),
  recommendation: z.enum([
    "STRONGLY_RECOMMEND",
    "RECOMMEND",
    "CONSIDER_ONLINE",
    "DO_NOT_RECOMMEND",
  ]),
  comments: z.string().trim().max(1500).optional(),
});

export const adminSelectionSchema = z.object({
  decision: z.enum([
    "SELECTED_PHYSICAL",
    "SELECTED_ONLINE",
    "WAITLISTED",
    "NOT_SELECTED",
  ]),
  cohortId: z.string().trim().min(1).optional(),
  rationale: z.string().trim().max(1000).optional(),
});

export const adminBulkSelectionSchema = adminSelectionSchema.extend({
  applicationIds: z
    .array(z.string().trim().min(1))
    .min(1, "Select at least one application")
    .max(100, "Cannot process more than 100 applications at once"),
});

export const adminCohortUpdateSchema = z.object({
  status: z.enum(["PLANNED", "ACTIVE", "COMPLETED"]).optional(),
  scheduleNotesEn: z.string().trim().max(2000).optional(),
  scheduleNotesNe: z.string().trim().max(2000).optional(),
  announcementEn: z.string().trim().max(2000).optional(),
  announcementNe: z.string().trim().max(2000).optional(),
});

export const trainingScheduleDaySchema = z.object({
  date: z.string().trim().min(1).max(40),
  labelEn: z.string().trim().max(80).optional().default(""),
  labelNe: z.string().trim().max(80).optional().default(""),
  startTime: z.string().trim().min(1).max(20),
  endTime: z.string().trim().min(1).max(20),
  enabled: z.boolean().default(true),
});

export const adminSettingsUpdateSchema = z.object({
  registrationOpen: z.boolean(),
  registrationStart: z.string().trim().nullable().optional(),
  registrationEnd: z.string().trim().nullable().optional(),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().trim().min(3).max(80),
  contentEnJson: z.record(z.string(), z.unknown()),
  contentNeJson: z.record(z.string(), z.unknown()),
  trainingSchedule: z.array(trainingScheduleDaySchema).max(60).optional(),
});
