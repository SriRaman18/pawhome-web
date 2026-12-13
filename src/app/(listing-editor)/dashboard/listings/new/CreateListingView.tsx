"use client";

import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import { useRouter } from "next/navigation";
import { ListingForm } from "@/components/listings/ListingForm";
import { listingsApi } from "@/lib/api/listings";
import { useAuth } from "@/lib/auth/AuthProvider";
import { catName } from "@/lib/format";
import { listingLinks } from "@/lib/listings";
import { useNotify } from "@/lib/notify/NotifyProvider";
import { EMPTY_LISTING } from "@/lib/validation/listing";

/** "Create a cat listing": POST /cats, then back to My listings. */
export function CreateListingView() {
  const { user } = useAuth();
  const router = useRouter();
  const notify = useNotify();

  return (
    <Container maxWidth={false} sx={{ maxWidth: 896, py: 4, display: "flex", flexDirection: "column", gap: 3 }}>
      <Box>
        <Typography variant="h2" component="h1">
          Create a cat listing
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Required fields are marked with *. Name and exact age are optional if unknown.
        </Typography>
      </Box>

      <ListingForm
        mode="create"
        // Most people list a cat where they live, so start from the profile's location.
        defaultValues={{
          ...EMPTY_LISTING,
          location: { state: user?.location.state ?? "", city: user?.location.city ?? "" },
        }}
        initialPhotos={[]}
        onSubmit={async (input) => {
          const cat = await listingsApi.create(input);
          notify(`${catName(cat.name)} is now listed`);
          router.push(listingLinks.inList(cat.id));
        }}
      />
    </Container>
  );
}
