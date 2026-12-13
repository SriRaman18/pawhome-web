import { apiDelete, apiPatch, apiPost, apiPut } from "./client";
import type {
  AgeCategory,
  Gender,
  IndianState,
  HappyTailOwnerView,
  NeuteredStatus,
  OwnerCat,
  Personality,
  VaccinationStatus,
} from "./types";

/**
 * The owner's side of a listing: create, edit, remove, reopen.
 * (GET /users/me/cats is myCatsApi in favourites.ts; the owner's view of one cat is
 * GET /cats/:id, which adds the owner fields when you own it.)
 *
 * Rules the backend enforces (the UI follows `allowedActions`, never guesses):
 *   - edit/delete: only while available, or reserved after a cancelled arrangement;
 *   - reopen: only reserved listings whose accepted arrangement was cancelled;
 *   - otherwise 409 STATE_CHANGED with the fresh listing in `details`.
 */

export type ListingInput = {
  name?: string | null;
  age?: { years?: number; months?: number } | null;
  ageCategory: AgeCategory;
  breed: string;
  gender: Gender;
  description: string;
  /** 1–5 Cloudinary images uploaded with a "cat" signature; the first is the cover. */
  photos: { publicId: string }[];
  location: { state: IndianState; city: string };
  personality: Personality[];
  health: { vaccination: VaccinationStatus; neutered: NeuteredStatus; medicalNotes?: string };
  specialCare?: string | null;
  rehomingReason?: string | null;
  /** ISO date-time, in the future and at most 30 days away. */
  urgency?: { reason: string; expiresAt: string } | null;
};

const catPath = (catId: string) => `/cats/${encodeURIComponent(catId)}`;

export const listingsApi = {
  /** POST /cats → the new listing (owner view). */
  create: (input: ListingInput) => apiPost<OwnerCat>("/cats", input),

  /** PATCH /cats/:id: only the fields sent change; null removes optional ones. */
  update: (catId: string, input: Partial<ListingInput>) => apiPatch<OwnerCat>(catPath(catId), input),

  /** DELETE /cats/:id: the listing disappears and pending applications are declined. */
  remove: (catId: string) => apiDelete(catPath(catId)),

  /** POST /cats/:id/reopen: after a cancelled arrangement, the cat is available again. */
  reopen: (catId: string) => apiPost<OwnerCat>(`${catPath(catId)}/reopen`),
};

/** What PUT/DELETE /cats/:id/happy-tail return: the owner's view of the story. */
export type HappyTailResult = HappyTailOwnerView & { catId: string };

/**
 * The owner's Happy Tails story for an adopted cat. It lives on the cat itself.
 *   - publish: creates or edits the story and makes it public at once (no drafts).
 *     `consent: true` is required on every call; the backend rejects anything else.
 *   - unpublish: hides it; the text is kept so it can be published again.
 * Not adopted any more → 409 STATE_CHANGED; no story to unpublish → 404.
 */
export const happyTailApi = {
  publish: (catId: string, story: string) =>
    apiPut<HappyTailResult>(`${catPath(catId)}/happy-tail`, { story, consent: true }),
  unpublish: (catId: string) => apiDelete<HappyTailResult>(`${catPath(catId)}/happy-tail`),
};
