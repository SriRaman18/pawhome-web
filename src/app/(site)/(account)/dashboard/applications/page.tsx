import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/LoadingState";
import { ApplicationsView } from "./ApplicationsView";

export const metadata: Metadata = { title: "Applications" };

/** Signed-in only: shown after the browser's session check, never part of the instant UI. */
export const instant = false;

/** /dashboard/applications(?view=applicant). Reads the URL, so it sits inside <Suspense>. */
export default function ApplicationsPage() {
  return (
    <Suspense fallback={<LoadingState label="Loading applications…" />}>
      <ApplicationsView />
    </Suspense>
  );
}
