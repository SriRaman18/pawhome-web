import { z } from "zod";
import {
  AGE_CATEGORIES,
  GENDERS,
  INDIAN_STATES,
  NEUTERED_STATUSES,
  PERSONALITIES,
  VACCINATION_STATUSES,
  type CatDetail,
  type IndianState,
} from "@/lib/api/types";
import type { ListingInput } from "@/lib/api/listings";

/**
 * The create/edit listing form. Same limits as the backend (cat.validation.ts), checked
 * here first so mistakes show up next to the field before anything is sent.
 * Photos are not part of this schema: the photo manager keeps its own state.
 */

export const MAX_PHOTOS = 5;
export const DESCRIPTION_MIN = 50;
export const DESCRIPTION_MAX = 2000;
const URGENCY_MAX_DAYS = 30;

/** "" or a whole number in [min, max]. Number inputs give strings; "" means "not given". */
const optionalWhole = (max: number, message: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || (/^\d+$/.test(value) && Number(value) <= max), message);

const choice = <T extends readonly [string, ...string[]]>(values: T, message: string) =>
  z.union([z.enum(values), z.literal("")]).refine((value) => value !== "", message);

const longText = (label: string) => z.string().trim().max(1000, `${label} must be at most 1000 characters`);

/** Local calendar date "2026-12-13" (what <input type="date"> uses). */
export function toDateInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The first and last day the urgency date picker allows: today … today + 30 days. */
export function urgencyDateBounds(now = new Date()): { min: string; max: string } {
  const max = new Date(now);
  max.setDate(max.getDate() + URGENCY_MAX_DAYS);
  return { min: toDateInput(now), max: toDateInput(max) };
}

/**
 * A chosen day → the ISO time the urgency ends: the end of that day, but never more than
 * 30 days from now (the backend's limit, measured to the minute).
 */
export function urgencyEndsAt(day: string, now = Date.now()): string {
  const endOfDay = new Date(`${day}T23:59:00`).getTime();
  const latest = now + URGENCY_MAX_DAYS * 24 * 60 * 60 * 1000 - 60_000;
  return new Date(Math.min(endOfDay, latest)).toISOString();
}

export const listingSchema = z
  .object({
    name: z.string().trim().max(40, "Name must be at most 40 characters"),
    breed: z
      .string()
      .trim()
      .min(1, "Enter the breed (or \"Domestic Shorthair\" if unsure)")
      .min(2, "Breed must be at least 2 characters")
      .max(60, "Breed must be at most 60 characters"),
    ageCategory: choice(AGE_CATEGORIES, "Choose an age category"),
    gender: choice(GENDERS, "Choose a gender"),
    years: optionalWhole(25, "Years must be a whole number from 0 to 25"),
    months: optionalWhole(11, "Months must be a whole number from 0 to 11"),
    description: z
      .string()
      .trim()
      .min(1, "Describe the cat")
      .min(DESCRIPTION_MIN, `Write at least ${DESCRIPTION_MIN} characters`)
      .max(DESCRIPTION_MAX, `Description must be at most ${DESCRIPTION_MAX} characters`),
    personality: z.array(z.enum(PERSONALITIES)),
    vaccination: z.enum(VACCINATION_STATUSES),
    neutered: z.enum(NEUTERED_STATUSES),
    medicalNotes: longText("Medical notes"),
    specialCare: longText("Special care"),
    rehomingReason: longText("Rehoming reason"),
    location: z.object({
      state: choice(INDIAN_STATES, "Choose the state"),
      city: z
        .string()
        .trim()
        .min(1, "Enter the city")
        .min(2, "City must be at least 2 characters")
        .max(60, "City must be at most 60 characters"),
    }),
    urgencyReason: z.string().trim().max(300, "Urgency reason must be at most 300 characters"),
    urgencyDate: z.string(),
  })
  .superRefine((values, ctx) => {
    // Urgency is optional, but a reason and an end date go together.
    const reason = values.urgencyReason.trim();
    const day = values.urgencyDate;
    if (!reason && !day) return;
    if (!reason) {
      ctx.addIssue({ code: "custom", path: ["urgencyReason"], message: "Say why it's urgent, or clear the date" });
    } else if (reason.length < 10) {
      ctx.addIssue({ code: "custom", path: ["urgencyReason"], message: "Urgency reason must be at least 10 characters" });
    }
    if (!day) {
      ctx.addIssue({ code: "custom", path: ["urgencyDate"], message: "Choose when a home is needed by" });
    } else {
      const { min, max } = urgencyDateBounds();
      if (day < min) ctx.addIssue({ code: "custom", path: ["urgencyDate"], message: "Choose today or a later date" });
      if (day > max) ctx.addIssue({ code: "custom", path: ["urgencyDate"], message: "Urgency can last at most 30 days" });
    }
  });

export type ListingValues = z.input<typeof listingSchema>;

export const EMPTY_LISTING: ListingValues = {
  name: "",
  breed: "",
  ageCategory: "",
  gender: "",
  years: "",
  months: "",
  description: "",
  personality: [],
  vaccination: "unknown",
  neutered: "unknown",
  medicalNotes: "",
  specialCare: "",
  rehomingReason: "",
  location: { state: "", city: "" },
  urgencyReason: "",
  urgencyDate: "",
};

/** An existing listing → form values (for editing). */
export function listingToValues(cat: CatDetail, now = Date.now()): ListingValues {
  // Only a still-running urgency is filled in: an ended one can't be sent back unchanged
  // (the backend requires a future date), so the owner starts fresh if they want one.
  const urgency = cat.urgencySettings && new Date(cat.urgencySettings.expiresAt).getTime() > now ? cat.urgencySettings : null;
  return {
    name: cat.name ?? "",
    breed: cat.breed,
    ageCategory: cat.ageCategory,
    gender: cat.gender,
    years: cat.age?.years != null ? String(cat.age.years) : "",
    months: cat.age?.months != null ? String(cat.age.months) : "",
    description: cat.description,
    personality: [...cat.personality],
    vaccination: cat.health.vaccination,
    neutered: cat.health.neutered,
    medicalNotes: cat.health.medicalNotes ?? "",
    specialCare: cat.specialCare ?? "",
    rehomingReason: cat.rehomingReason ?? "",
    location: { state: cat.location.state, city: cat.location.city },
    urgencyReason: urgency?.reason ?? "",
    urgencyDate: urgency ? toDateInput(new Date(urgency.expiresAt)) : "",
  };
}

/** Form values → the request body. `mode` decides how "empty" is sent. */
export function valuesToInput(
  values: ListingValues,
  photos: { publicId: string }[],
  mode: "create" | "edit",
): ListingInput {
  // On create an empty field is simply left out; on edit null removes the old value.
  const empty = mode === "create" ? undefined : null;
  const text = (value: string) => value.trim() || empty;

  const age =
    values.years.trim() === "" && values.months.trim() === ""
      ? empty
      : {
          ...(values.years.trim() !== "" && { years: Number(values.years) }),
          ...(values.months.trim() !== "" && { months: Number(values.months) }),
        };

  const reason = values.urgencyReason.trim();
  const urgency = reason && values.urgencyDate ? { reason, expiresAt: urgencyEndsAt(values.urgencyDate) } : empty;

  return {
    name: text(values.name),
    age,
    ageCategory: values.ageCategory as ListingInput["ageCategory"],
    breed: values.breed.trim(),
    gender: values.gender as ListingInput["gender"],
    description: values.description.trim(),
    photos: photos.map(({ publicId }) => ({ publicId })),
    location: { state: values.location.state as IndianState, city: values.location.city.trim() },
    personality: values.personality,
    health: {
      vaccination: values.vaccination,
      neutered: values.neutered,
      // Not sending it clears it: the backend replaces the whole health object.
      ...(values.medicalNotes.trim() && { medicalNotes: values.medicalNotes.trim() }),
    },
    specialCare: text(values.specialCare),
    rehomingReason: text(values.rehomingReason),
    urgency,
  };
}

/** Backend error paths → form field names (for placing 400 errors under inputs). */
export const SERVER_FIELD_MAP: Record<string, keyof ListingValues | "location.state" | "location.city"> = {
  name: "name",
  breed: "breed",
  ageCategory: "ageCategory",
  gender: "gender",
  "age.years": "years",
  "age.months": "months",
  description: "description",
  personality: "personality",
  "health.vaccination": "vaccination",
  "health.neutered": "neutered",
  "health.medicalNotes": "medicalNotes",
  specialCare: "specialCare",
  rehomingReason: "rehomingReason",
  "location.state": "location.state",
  "location.city": "location.city",
  urgency: "urgencyReason",
  "urgency.reason": "urgencyReason",
  "urgency.expiresAt": "urgencyDate",
};
