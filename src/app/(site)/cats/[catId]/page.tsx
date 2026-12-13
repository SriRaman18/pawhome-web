import Container from "@mui/material/Container";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/common/LoadingState";
import { CatDetailsView } from "./CatDetailsView";

export const metadata: Metadata = {
  title: "Cat details",
};

/**
 * /cats/:catId. The cat id is only known at request time, so (with Cache Components)
 * reading it happens inside <Suspense>. The details themselves load in the browser.
 */
export default function CatDetailsPage({ params }: PageProps<"/cats/[catId]">) {
  return (
    <Suspense
      fallback={
        <Container maxWidth="lg">
          <LoadingState label="Loading cat details…" />
        </Container>
      }
    >
      {params.then(({ catId }) => (
        <CatDetailsView catId={catId} />
      ))}
    </Suspense>
  );
}
