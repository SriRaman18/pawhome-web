/**
 * Where the owner manages a listing: its applications and its Happy Tails story.
 */
export const listingLinks = {
  list: "/dashboard/listings",
  /** My listings, scrolled to this cat (used by the dashboard's "Decide"). */
  inList: (catId: string) => `/dashboard/listings#listing-${encodeURIComponent(catId)}`,
  create: "/dashboard/listings/new",
  edit: (catId: string) => `/dashboard/listings/${encodeURIComponent(catId)}/edit`,
  applications: (catId: string) => `/dashboard/listings/${encodeURIComponent(catId)}/applications`,
  story: (catId: string) => `/dashboard/listings/${encodeURIComponent(catId)}/story`,
};
