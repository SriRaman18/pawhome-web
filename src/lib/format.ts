import type {
  AgeCategory,
  CatAge,
  Gender,
  NeuteredStatus,
  Personality,
  VaccinationStatus,
} from "./api/types";

/**
 * Display wording for API values, in one place so every screen says the same thing.
 * (The API sends codes like "good_with_children"; people should read "Good with children".)
 */

export const AGE_CATEGORY_LABEL: Record<AgeCategory, string> = {
  kitten: "Kitten",
  adult: "Adult",
  senior: "Senior",
  unknown: "Age unknown",
};

export const GENDER_LABEL: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  unknown: "Gender unknown",
};

export const PERSONALITY_LABEL: Record<Personality, string> = {
  friendly: "Friendly",
  playful: "Playful",
  calm: "Calm",
  independent: "Independent",
  shy: "Shy",
  good_with_children: "Good with children",
  good_with_pets: "Good with other pets",
};

export const VACCINATION_LABEL: Record<VaccinationStatus, string> = {
  vaccinated: "Vaccinated",
  partial: "Partially vaccinated",
  not_vaccinated: "Not vaccinated",
  unknown: "Unknown",
};

export const NEUTERED_LABEL: Record<NeuteredStatus, string> = {
  yes: "Yes",
  no: "No",
  unknown: "Unknown",
};

/** Cats may be listed without a name. */
export function catName(name: string | null): string {
  return name ?? "Unnamed cat";
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Exact age as given by the owner: "1 yr 4 mos", "2 yrs", "4 months". Null when unknown. */
export function exactAge(age: CatAge | null): string | null {
  if (!age) return null;
  const years = age.years ?? 0;
  const months = age.months ?? 0;
  if (years > 0 && months > 0) return `${plural(years, "yr", "yrs")} ${plural(months, "mo", "mos")}`;
  if (years > 0) return plural(years, "yr", "yrs");
  if (months > 0) return plural(months, "month", "months");
  if (age.years === 0 && age.months === 0) return "Under a month";
  return null;
}

/** Card line: "Adult · 1 yr 4 mos · Calico". */
export function catSummaryLine(cat: { ageCategory: AgeCategory; age: CatAge | null; breed: string }): string {
  return [AGE_CATEGORY_LABEL[cat.ageCategory], exactAge(cat.age), cat.breed].filter(Boolean).join(" · ");
}

/** Detail subtitle: "Calico · Adult (1 yr 4 mos) · Female". */
export function catDetailLine(cat: {
  ageCategory: AgeCategory;
  age: CatAge | null;
  breed: string;
  gender: Gender;
}): string {
  const exact = exactAge(cat.age);
  const age = exact ? `${AGE_CATEGORY_LABEL[cat.ageCategory]} (${exact})` : AGE_CATEGORY_LABEL[cat.ageCategory];
  return [cat.breed, age, cat.gender === "unknown" ? null : GENDER_LABEL[cat.gender]].filter(Boolean).join(" · ");
}

export function placeLabel(location: { city: string; state: string }): string {
  return `${location.city}, ${location.state}`;
}

// ---------- Dates (shown in the viewer's own time zone) ----------

const shortDate = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const shortDateWithYear = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const longDate = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const monthYear = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" });

/** "4 Dec" this year, "4 Dec 2025" otherwise. */
export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return date.getFullYear() === new Date().getFullYear() ? shortDate.format(date) : shortDateWithYear.format(date);
}

/** "04 Dec 2026" */
export function formatLongDate(iso: string): string {
  return longDate.format(new Date(iso));
}

/** Happy Tails "YYYY-MM" → "Nov 2026". */
export function formatAdoptionMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split("-").map(Number);
  return monthYear.format(new Date(year, month - 1, 1));
}

/** "Member since Mar 2025" */
export function formatMemberSince(iso: string): string {
  return monthYear.format(new Date(iso));
}

const relative = new Intl.RelativeTimeFormat("en-IN", { numeric: "auto" });

/**
 * "just now", "5 minutes ago", "yesterday", "3 days ago"; older than four weeks → "4 Dec".
 * Uses the clock, so call it only in client components after the page has loaded.
 */
export function formatRelative(iso: string, now: number = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return "just now";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86_400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 28 * 86_400) return relative.format(Math.round(seconds / 86_400), "day");
  return formatShortDate(iso);
}

/** "Ananya Krishnan" → "Ananya" */
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}
