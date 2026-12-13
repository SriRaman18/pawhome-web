import { useSyncExternalStore } from "react";
import {
  AGE_CATEGORIES,
  CAT_SORTS,
  GENDERS,
  INDIAN_STATES,
  type AgeCategory,
  type CatSearchQuery,
  type CatSort,
  type Gender,
  type IndianState,
} from "@/lib/api/types";

/**
 * Explore filters live in the URL (?state=Kerala&urgent=true&page=2), so a search can be
 * bookmarked, shared, and restored with the Back button.
 *
 * The URL is user-editable, so every value is checked here before it reaches the API:
 * unknown or malformed values are simply dropped (the API would reject them with 400).
 */

export const EXPLORE_PAGE_SIZE = 12;

export type ExploreFilters = {
  q: string;
  state: IndianState | "";
  city: string;
  breed: string;
  gender: Gender | "";
  ageCategory: AgeCategory | "";
  urgent: boolean;
  includeReserved: boolean;
  sort: CatSort;
  page: number;
};

export const DEFAULT_FILTERS: ExploreFilters = {
  q: "",
  state: "",
  city: "",
  breed: "",
  gender: "",
  ageCategory: "",
  urgent: false,
  includeReserved: false,
  sort: "newest",
  page: 1,
};

const oneOf = <T extends string>(list: readonly T[], value: string | null): T | "" =>
  value !== null && (list as readonly string[]).includes(value) ? (value as T) : "";

/** Trimmed text within the API's length limit, or "". */
const text = (value: string | null, max: number) => {
  const trimmed = (value ?? "").trim();
  return trimmed.length <= max ? trimmed : trimmed.slice(0, max);
};

export function parseFilters(params: URLSearchParams): ExploreFilters {
  const page = Number(params.get("page"));
  return {
    q: text(params.get("q"), 100),
    state: oneOf(INDIAN_STATES, params.get("state")),
    city: text(params.get("city"), 60),
    breed: text(params.get("breed"), 60),
    gender: oneOf(GENDERS, params.get("gender")),
    ageCategory: oneOf(AGE_CATEGORIES, params.get("ageCategory")),
    urgent: params.get("urgent") === "true",
    includeReserved: params.get("includeReserved") === "true",
    sort: oneOf(CAT_SORTS, params.get("sort")) || "newest",
    page: Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1,
  };
}

/** Back to a URL query string. Defaults are left out to keep URLs short. */
export function filtersToSearch(filters: ExploreFilters): string {
  const params = new URLSearchParams();
  for (const key of Object.keys(DEFAULT_FILTERS) as (keyof ExploreFilters)[]) {
    const value = filters[key];
    if (value === DEFAULT_FILTERS[key] || value === "") continue;
    params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `?${search}` : "";
}

/** The query for GET /cats. */
export function filtersToQuery(filters: ExploreFilters): CatSearchQuery {
  return {
    page: filters.page,
    limit: EXPLORE_PAGE_SIZE,
    q: filters.q || undefined,
    state: filters.state || undefined,
    city: filters.city || undefined,
    breed: filters.breed || undefined,
    gender: filters.gender || undefined,
    ageCategory: filters.ageCategory || undefined,
    urgent: filters.urgent || undefined,
    includeReserved: filters.includeReserved || undefined,
    sort: filters.sort,
  };
}

/** True when anything narrows the results (sort and page don't). */
export function hasActiveFilters(filters: ExploreFilters): boolean {
  const narrowing: (keyof ExploreFilters)[] = ["q", "state", "city", "breed", "gender", "ageCategory", "urgent", "includeReserved"];
  return narrowing.some((key) => filters[key] !== DEFAULT_FILTERS[key]);
}

// ---------- "Return to exploration" ----------

let lastExploreHref = "/cats";

/** Remembered while the tab is open, so a details page can go back to the same search. */
export function rememberExploreHref(href: string) {
  lastExploreHref = href;
}

const noSubscription = () => () => {};

/**
 * The last Explore URL. The server (and the first browser render) always use "/cats",
 * so the HTML matches during hydration; the real value takes over right after.
 */
export function useLastExploreHref(): string {
  return useSyncExternalStore(
    noSubscription,
    () => lastExploreHref,
    () => "/cats",
  );
}
