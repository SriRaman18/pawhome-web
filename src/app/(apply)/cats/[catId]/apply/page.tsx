import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/LoadingState";
import { ApplyView } from "./ApplyView";

export const metadata: Metadata = { title: "Apply to adopt" };

/** Signed-in only: shown after the browser's session check, never part of the instant UI. */
export const instant = false;

/** /cats/:catId/apply */
export default function ApplyPage({ params }: PageProps<"/cats/[catId]/apply">) {
  return (
    <Suspense fallback={<LoadingState label="Loading…" />}>
      {params.then(({ catId }) => (
        <ApplyView catId={catId} />
      ))}
    </Suspense>
  );
}
