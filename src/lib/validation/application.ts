import { z } from "zod";
import type { ApplyInput } from "@/lib/api/types";

/**
 * "Apply to adopt". Same limits as the backend (application.validation.ts), so a too-short
 * answer is flagged before sending. Minimums push for thoughtful answers, as the design asks.
 */

const required = (empty: string, label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .min(1, empty)
    .min(min, `${label}: write at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`);

const optional = (label: string, max: number) => z.string().trim().max(max, `${label} must be at most ${max} characters`);

export const APPLY_LIMITS = {
  motivation: { min: 50, max: 1000 },
  experience: { min: 20, max: 1000 },
  homeEnvironment: { min: 50, max: 1000 },
  longTermPlan: { min: 50, max: 1000 },
} as const;

export const applySchema = z.object({
  motivation: required("Tell the caregiver why you want to adopt", "Motivation", 50, 1000),
  experience: required("Describe your experience with pets", "Experience", 20, 1000),
  homeEnvironment: required("Describe where the cat will live", "Home environment", 50, 1000),
  existingPets: optional("Existing pets", 500),
  longTermPlan: required("Describe how you'll care for the cat", "Long-term plan", 50, 1000),
  message: optional("Message", 1000),
  // Unchecked → false; the backend requires `true`.
  phoneConsent: z.boolean().refine((value) => value, "Agree to share your phone number to apply"),
});

export type ApplyValues = z.input<typeof applySchema>;

export const EMPTY_APPLICATION: ApplyValues = {
  motivation: "",
  experience: "",
  homeEnvironment: "",
  existingPets: "",
  longTermPlan: "",
  message: "",
  phoneConsent: false,
};

export function toApplyInput(values: ApplyValues): ApplyInput {
  const existingPets = values.existingPets.trim();
  const message = values.message.trim();
  return {
    answers: {
      motivation: values.motivation.trim(),
      experience: values.experience.trim(),
      homeEnvironment: values.homeEnvironment.trim(),
      ...(existingPets && { existingPets }),
      longTermPlan: values.longTermPlan.trim(),
      ...(message && { message }),
    },
    phoneConsent: true,
  };
}

/** Backend error paths ("answers.motivation") → form fields. */
export function applyFieldFromServer(path: string): keyof ApplyValues | null {
  const field = path.replace(/^answers\./, "");
  return field in EMPTY_APPLICATION ? (field as keyof ApplyValues) : null;
}
