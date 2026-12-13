import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/LoadingState";
import { ApplicationDetailView } from "./ApplicationDetailView";

export const metadata: Metadata = { title: "Application" };

/** Signed-in only: shown after the browser's session check, never part of the instant UI. */
export const instant = false;

/** /applications/:applicationId: one application, for its owner or its applicant. */
export default function ApplicationPage({ params }: PageProps<"/applications/[applicationId]">) {
  return (
    <Suspense fallback={<LoadingState label="Loading application…" />}>
      {params.then(({ applicationId }) => (
        <ApplicationDetailView applicationId={applicationId} />
      ))}
    </Suspense>
  );
}
