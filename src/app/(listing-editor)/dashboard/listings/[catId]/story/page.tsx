import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/LoadingState";
import { StoryView } from "./StoryView";

export const metadata: Metadata = { title: "Manage Happy Tails story" };

/** Signed-in only (see the edit page): not part of the instant (prefetched) UI. */
export const instant = false;

/** /dashboard/listings/:catId/story. The id is read inside <Suspense> (Cache Components). */
export default function StoryPage({ params }: { params: Promise<{ catId: string }> }) {
  return (
    <Suspense fallback={<LoadingState label="Loading story…" />}>
      {params.then(({ catId }) => (
        <StoryView catId={catId} />
      ))}
    </Suspense>
  );
}
