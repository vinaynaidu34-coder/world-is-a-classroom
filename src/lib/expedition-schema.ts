import { z } from "zod";

export const APP_VERSION = 1;
export const STORAGE_KEY = "world-is-a-classroom:data:v1";

export const expeditionStatuses = ["planning", "underway", "paused", "complete"] as const;
export const itineraryKinds = ["destination", "activity"] as const;
export const itineraryStatuses = ["idea", "planned", "booked", "completed", "cancelled"] as const;
export const placeTypes = [
  "unesco-world-heritage",
  "unesco-creative-gastronomy",
  "festival",
  "cultural-experience",
  "outdoor-adventure",
  "diving",
] as const;
export const verificationStatuses = ["unverified", "verified", "not-applicable"] as const;
export const researchStatuses = [
  "unverified",
  "cross-checked",
  "verified",
  "personal-observation",
] as const;
export const transactionTypes = ["expense", "income"] as const;

const id = z.string().min(1).max(100);
const text = (max: number) => z.string().trim().max(max);
const requiredText = (max: number) => z.string().trim().min(1, "This field is required.").max(max);
const nullableAmount = z.number().finite().nonnegative().max(1_000_000_000).nullable();
const dateField = z.string().refine((value) => {
  if (value === "") return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Enter a valid date.");
const requiredDate = dateField.refine((value) => value !== "", "Choose a date.");
const urlField = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    if (value === "") return true;
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }, "Use a complete http:// or https:// URL.");
const currency = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{3}$/, "Use a three-letter currency code.")
  .transform((value) => value.toUpperCase());

export const expeditionSchema = z
  .object({
    title: requiredText(120),
    status: z.enum(expeditionStatuses),
    startDate: dateField,
    endDate: dateField,
    daysElapsed: z.number().int().nonnegative().max(100000).nullable(),
    daysRemaining: z.number().int().nonnegative().max(100000).nullable(),
    targetBudget: nullableAmount,
    budgetCurrency: currency,
  })
  .strict();

export const itineraryItemSchema = z
  .object({
    id,
    kind: z.enum(itineraryKinds),
    title: requiredText(160),
    date: dateField,
    endDate: dateField,
    country: text(100),
    cityRegion: text(120),
    category: text(80),
    status: z.enum(itineraryStatuses),
    notes: text(5000),
    estimatedCost: nullableAmount,
    estimatedCurrency: currency,
    links: z
      .array(urlField.refine((value) => value !== "", "Enter a link or remove the empty line."))
      .max(20),
  })
  .strict();

export const placeSchema = z
  .object({
    id,
    type: z.enum(placeTypes),
    name: requiredText(180),
    country: text(100),
    cityRegion: text(120),
    sourceName: text(180),
    sourceUrl: urlField,
    verification: z.enum(verificationStatuses),
    notes: text(5000),
  })
  .strict();

export const journalEntrySchema = z
  .object({
    id,
    date: requiredDate,
    title: requiredText(180),
    location: text(180),
    tags: z.array(text(40).refine((value) => value !== "")).max(20),
    text: requiredText(20000),
    imageUrl: urlField,
  })
  .strict();

export const transactionSchema = z
  .object({
    id,
    type: z.enum(transactionTypes),
    amount: z.number().finite().positive("Enter an amount greater than zero.").max(1_000_000_000),
    currency,
    category: requiredText(80),
    date: requiredDate,
    notes: text(3000),
  })
  .strict();

export const researchNoteSchema = z
  .object({
    id,
    sourceTitle: requiredText(240),
    url: urlField,
    dateAccessed: requiredDate,
    topic: requiredText(140),
    confidence: z.enum(researchStatuses),
    sourcedFacts: text(12000),
    personalObservations: text(12000),
  })
  .strict();

export const appDataSchema = z
  .object({
    version: z.literal(APP_VERSION),
    expedition: expeditionSchema,
    itinerary: z.array(itineraryItemSchema).max(10000),
    places: z.array(placeSchema).max(10000),
    journal: z.array(journalEntrySchema).max(10000),
    transactions: z.array(transactionSchema).max(10000),
    research: z.array(researchNoteSchema).max(10000),
  })
  .strict();

export const exportEnvelopeSchema = z
  .object({
    app: z.literal("World Is a Classroom"),
    version: z.literal(APP_VERSION),
    exportedAt: z.string().datetime(),
    data: appDataSchema,
  })
  .strict();

export type Expedition = z.infer<typeof expeditionSchema>;
export type ItineraryItem = z.infer<typeof itineraryItemSchema>;
export type Place = z.infer<typeof placeSchema>;
export type JournalEntry = z.infer<typeof journalEntrySchema>;
export type Transaction = z.infer<typeof transactionSchema>;
export type ResearchNote = z.infer<typeof researchNoteSchema>;
export type AppData = z.infer<typeof appDataSchema>;
export type ExportEnvelope = z.infer<typeof exportEnvelopeSchema>;
export type PlaceType = (typeof placeTypes)[number];
export type VerificationStatus = (typeof verificationStatuses)[number];
export type ResearchStatus = (typeof researchStatuses)[number];

export function createEmptyData(): AppData {
  return {
    version: APP_VERSION,
    expedition: {
      title: "World Is a Classroom",
      status: "planning",
      startDate: "",
      endDate: "",
      daysElapsed: null,
      daysRemaining: null,
      targetBudget: null,
      budgetCurrency: "USD",
    },
    itinerary: [],
    places: [],
    journal: [],
    transactions: [],
    research: [],
  };
}

export function createExportEnvelope(data: AppData): ExportEnvelope {
  return {
    app: "World Is a Classroom",
    version: APP_VERSION,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function parseExport(json: string): AppData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error("This file is not valid JSON. Choose a JSON backup exported by this app.");
  }
  const result = exportEnvelopeSchema.safeParse(parsed);
  if (!result.success) {
    const issue = result.error.issues[0];
    const location = issue?.path.length ? ` at ${issue.path.join(".")}` : "";
    throw new Error(
      `This backup is not compatible${location}: ${issue?.message ?? "invalid data"}`,
    );
  }
  return result.data.data;
}