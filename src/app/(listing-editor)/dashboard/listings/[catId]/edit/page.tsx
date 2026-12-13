import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/LoadingState";
import { EditListingView } from "./EditListingView";

export const metadata: Metadata = { title: "Edit listing" };

/**
 * Signed-in only: <RequireAuth> shows this page after the session check in the browser,
 * so it is never part of the instant (prefetched) UI. Tells Next not to expect that.
 */
export const instant = false;

/** /dashboard/listings/:catId/edit. The id is read inside <Suspense> (Cache Components). */
export default function EditListingPage({ params }: PageProps<"/dashboard/listings/[catId]/edit">) {
  return (
    <Suspense fallback={<LoadingState label="Loading listing…" />}>
      {params.then(({ catId }) => (
        <EditListingView catId={catId} />
      ))}
    </Suspense>
  );
}
