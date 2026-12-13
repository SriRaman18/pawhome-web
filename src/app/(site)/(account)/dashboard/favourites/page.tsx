import type { Metadata } from "next";
import { FavouritesView } from "./FavouritesView";

export const metadata: Metadata = { title: "Saved favourites" };

/** Signed-in only (see the listings page): not part of the instant (prefetched) UI. */
export const instant = false;

/** /dashboard/favourites: the cats you saved. */
export default function FavouritesPage() {
  return <FavouritesView />;
}
