import type { Metadata } from "next";
import { CreateListingView } from "./CreateListingView";

export const metadata: Metadata = { title: "List a cat" };

/**
 * Signed-in only: <RequireAuth> shows this page after the session check in the browser,
 * so it is never part of the instant (prefetched) UI. Tells Next not to expect that.
 */
export const instant = false;

/** /dashboard/listings/new */
export default function CreateListingPage() {
  return <CreateListingView />;
}
