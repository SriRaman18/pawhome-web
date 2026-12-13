import { apiGet } from "./client";
import type { HappyTail, Paginated, PlatformStats } from "./types";

/** Public, read-only endpoints used by Home and the Happy Tails page. */

export const happyTailsApi = {
  list: (query: { page?: number; limit?: number }, signal?: AbortSignal) =>
    apiGet<Paginated<HappyTail>>("/happy-tails", { params: query, signal }),
};

export const statsApi = {
  /** Each value is null below 10. */
  get: (signal?: AbortSignal) => apiGet<PlatformStats>("/stats", { signal }),
};
