import { apiGet } from "./client";
import type { CatCard, CatDetail, CatSearchQuery, Paginated } from "./types";

/** Drops empty values, so only real filters are sent (the API rejects unknown or empty ones). */
function toParams(query: CatSearchQuery): Record<string, string | number | boolean> {
  const params: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    params[key] = value as string | number | boolean;
  }
  return params;
}

export const catsApi = {
  /** GET /cats: public search. Available cats only unless includeReserved is true. */
  search: (query: CatSearchQuery, signal?: AbortSignal) =>
    apiGet<Paginated<CatCard>>("/cats", { params: toParams(query), signal }),

  /** GET /cats/:id: public details, personalised when logged in (isOwner, isSaved, ...). */
  get: (catId: string, signal?: AbortSignal) => apiGet<CatDetail>(`/cats/${encodeURIComponent(catId)}`, { signal }),

  /** GET /cats/:id/similar: up to 4 available cats. */
  similar: (catId: string, signal?: AbortSignal) =>
    apiGet<CatCard[]>(`/cats/${encodeURIComponent(catId)}/similar`, { signal }),
};
