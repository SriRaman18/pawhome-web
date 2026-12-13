import { apiGet, apiPost } from "./client";
import type { ApplicationDetail, ApplicationSummary, ApplyInput } from "./types";

/**
 * Adoption applications. There is no generic "update status": each step has its own
 * endpoint, and every step returns the application as it is afterwards (detailed).
 * If the state changed meanwhile, the 409 STATE_CHANGED error carries the fresh
 * application in `details`.
 */

/** The lifecycle steps, named as in the URL: POST /applications/:id/<action>. */
export type ApplicationAction = "accept" | "reject" | "withdraw" | "cancel" | "confirm-handover" | "confirm-receipt";

const path = (applicationId: string) => `/applications/${encodeURIComponent(applicationId)}`;

export const applicationsApi = {
  /** GET /applications/:id: answers and timeline included. Only the two parties may read it. */
  get: (applicationId: string, signal?: AbortSignal) => apiGet<ApplicationDetail>(path(applicationId), { signal }),

  /** POST /cats/:id/applications. 409 STATE_CHANGED if the cat isn't available; 409 DUPLICATE if you already applied. */
  apply: (catId: string, input: ApplyInput) =>
    apiPost<ApplicationDetail>(`/cats/${encodeURIComponent(catId)}/applications`, input),

  /** Owner: every application for one of your cats, newest first (summaries, no answers). */
  listForCat: (catId: string, signal?: AbortSignal) =>
    apiGet<ApplicationSummary[]>(`/cats/${encodeURIComponent(catId)}/applications`, { signal }),

  /** Runs one lifecycle step; the backend checks who may do it and when. */
  act: (applicationId: string, action: ApplicationAction) =>
    apiPost<ApplicationDetail>(`${path(applicationId)}/${action}`),
};
