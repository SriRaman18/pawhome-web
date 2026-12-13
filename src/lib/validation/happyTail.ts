import { z } from "zod";

/** The backend's limits for a Happy Tails story (trimmed text). */
export const STORY_LIMITS = { min: 20, max: 1000 } as const;

/**
 * The story form. `consent` is only asked for when the story isn't public yet
 * (first publish, or publishing again after unpublishing): `needsConsent` decides.
 * Editing a story that is already public keeps the consent given when it was published.
 */
export function storySchema(needsConsent: boolean) {
  return z.object({
    story: z
      .string()
      .trim()
      .min(STORY_LIMITS.min, `Write at least ${STORY_LIMITS.min} characters`)
      .max(STORY_LIMITS.max, `Keep it to ${STORY_LIMITS.max} characters or fewer`),
    consent: needsConsent
      ? z.boolean().refine((value) => value, { message: "Tick the box to agree to publish this story publicly" })
      : z.boolean(),
  });
}

export type StoryValues = { story: string; consent: boolean };
