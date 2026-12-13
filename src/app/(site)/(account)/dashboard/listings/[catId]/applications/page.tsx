import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/LoadingState";
import { ListingApplicationsView } from "./ListingApplicationsView";

export const metadata: Metadata = { title: "Applications for your cat" };

/** Signed-in only: shown after the browser's session check, never part of the instant UI. */
export const instant = false;

/** /dashboard/listings/:catId/applications: everyone who applied for one of your cats. */
export default function ListingApplicationsPage({ params }: PageProps<"/dashboard/listings/[catId]/applications">) {
  return (
    <Suspense fallback={<LoadingState label="Loading applications…" />}>
      {params.then(({ catId }) => (
        <ListingApplicationsView catId={catId} />
      ))}
    </Suspense>
  );
}
