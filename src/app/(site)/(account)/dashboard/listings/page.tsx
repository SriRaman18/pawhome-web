import type { Metadata } from "next";
import { MyListingsView } from "./MyListingsView";

export const metadata: Metadata = { title: "My listings" };

/**
 * Signed-in only: <RequireAuth> shows this page after the session check in the browser,
 * so it is never part of the instant (prefetched) UI. Tells Next not to expect that.
 */
export const instant = false;

/** /dashboard/listings: the cats you have listed. */
export default function MyListingsPage() {
  return <MyListingsView />;
}
