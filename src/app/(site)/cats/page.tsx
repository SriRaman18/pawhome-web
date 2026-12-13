import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CatGridSkeleton } from "@/components/cats/CatCard";
import { ExploreCats } from "./ExploreCats";

export const metadata: Metadata = {
  title: "Explore cats",
  description: "Browse cats across India who need a new home. Filter by city, age, gender and urgency.",
};

/**
 * /cats: the page shell is static; the filters and results read the URL, so they
 * render inside <Suspense> (required by Cache Components for useSearchParams).
 */
export default function ExplorePage() {
  return (
    <Container maxWidth="lg" sx={{ py: 4, display: "flex", flexDirection: "column", gap: 3 }}>
      <Box>
        <Typography variant="h2" component="h1">
          Cats looking for a home
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Search by name, breed, city, or description to find a cat who fits your home.
        </Typography>
      </Box>
      <Suspense fallback={<CatGridSkeleton count={3} />}>
        <ExploreCats />
      </Suspense>
    </Container>
  );
}
