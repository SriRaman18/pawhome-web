import { apiDelete, apiGet, apiPut } from "./client";
import type { FavouriteItem, OwnerCat, Paginated } from "./types";

const MAX_PAGE = 50; // the API's largest page size

export const favouritesApi = {
  list: (page: number, limit = MAX_PAGE, signal?: AbortSignal) =>
    apiGet<Paginated<FavouriteItem>>("/users/me/favourites", { params: { page, limit }, signal }),

  /** Idempotent: saving twice is fine. Own cats → 403; unavailable cats → 404. */
  add: (catId: string) => apiPut<{ catId: string; isSaved: true }>(`/users/me/favourites/${encodeURIComponent(catId)}`),

  /** Idempotent: always succeeds, even for cats that are no longer listed. */
  remove: (catId: string) => apiDelete(`/users/me/favourites/${encodeURIComponent(catId)}`),
};

export const myCatsApi = {
  list: (page: number, limit = MAX_PAGE, signal?: AbortSignal) =>
    apiGet<Paginated<OwnerCat>>("/users/me/cats", { params: { page, limit }, signal }),
};

/** Reads every page of a paginated endpoint and collects one value per item. */
export async function collectAll<T, V>(
  fetchPage: (page: number) => Promise<Paginated<T>>,
  pick: (item: T) => V,
): Promise<V[]> {
  const values: V[] = [];
  let page = 1;
  // Bounded: the API caps page at 1000.
  while (page <= 1000) {
    const result = await fetchPage(page);
    values.push(...result.items.map(pick));
    if (page >= result.pagination.totalPages) break;
    page += 1;
  }
  return values;
}
