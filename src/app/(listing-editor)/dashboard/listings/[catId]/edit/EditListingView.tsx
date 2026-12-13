"use client";

import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { ListingForm } from "@/components/listings/ListingForm";
import { photosFromListing } from "@/components/listings/PhotoManager";
import { catsApi } from "@/lib/api/cats";
import { toAppError } from "@/lib/api/errors";
import { listingsApi } from "@/lib/api/listings";
import type { CatDetail, CatStatus } from "@/lib/api/types";
import { catName } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { listingLinks } from "@/lib/listings";
import { useNotify } from "@/lib/notify/NotifyProvider";
import { listingToValues } from "@/lib/validation/listing";

const frame = { maxWidth: 896, py: 4, display: "flex", flexDirection: "column", gap: 3 } as const;

/** Why a listing can't be edited, in the design's "read-only" banner wording. */
function readOnlyReason(name: string, status: CatStatus): string {
  return status === "adopted"
    ? "Adopted listings are kept as a record and can no longer be edited."
    : `${name} has an accepted adoption arrangement, so the listing can't be changed while it is in progress.`;
}

/**
 * "Edit listing". The listing comes from GET /cats/:id, which includes the owner-only
 * fields (allowedActions, urgencySettings) when you own it.
 */
export function EditListingView({ catId }: { catId: string }) {
  const cat = useApiResource(`listing:${catId}`, (signal) => catsApi.get(catId, signal));
  // Set when saving finds the listing has become read-only (409): shown instead of the form.
  const [lockedStatus, setLockedStatus] = useState<CatStatus | null>(null);
  const router = useRouter();
  const notify = useNotify();

  if (cat.error && !cat.data) {
    return (
      <Container maxWidth={false} sx={frame}>
        <Card>
          <ErrorState
            error={cat.error}
            title={cat.error.kind === "not_found" || cat.error.kind === "validation" ? "Listing not found" : undefined}
            description={
              cat.error.kind === "not_found" || cat.error.kind === "validation"
                ? "This listing doesn't exist or was removed."
                : undefined
            }
            onRetry={cat.reload}
            action={
              <Button component={Link} href={listingLinks.list} variant="outlined">
                Back to my listings
              </Button>
            }
          />
        </Card>
      </Container>
    );
  }
  if (!cat.data) return <LoadingState label="Loading listing…" />;

  const listing: CatDetail = cat.data;
  const name = catName(listing.name);

  if (!listing.isOwner) {
    return (
      <Container maxWidth={false} sx={frame}>
        <Card>
          <ErrorState
            error={null}
            title="You can't edit this listing"
            description="Only the person who listed a cat can change its listing."
            action={
              <Button component={Link} href={listingLinks.list} variant="outlined">
                Back to my listings
              </Button>
            }
          />
        </Card>
      </Container>
    );
  }

  const status = lockedStatus ?? (listing.allowedActions?.edit ? null : listing.status);

  return (
    <Container maxWidth={false} sx={frame}>
      <Box>
        <Typography variant="h2" component="h1">
          Edit {name}&apos;s listing
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Required fields are marked with *. Changes appear on the public listing right away.
        </Typography>
      </Box>

      {status ? (
        <>
          <Alert severity="info" role="status">
            <AlertTitle>This listing is read-only</AlertTitle>
            {readOnlyReason(name, status)}
          </Alert>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button component={Link} href={listingLinks.list} variant="contained">
              Back to my listings
            </Button>
            <Button component={Link} href={`/cats/${encodeURIComponent(listing.id)}`} variant="outlined" color="inherit">
              View public listing
            </Button>
          </Box>
        </>
      ) : (
        <ListingForm
          mode="edit"
          defaultValues={listingToValues(listing)}
          initialPhotos={photosFromListing(listing.photos)}
          onSubmit={async (input, { urgencyChanged }) => {
            // Untouched urgency is left as it is (re-sending would move its end time).
            const body = { ...input };
            if (!urgencyChanged) delete body.urgency;
            try {
              await listingsApi.update(listing.id, body);
              notify(`${name}'s listing was updated`);
              router.push(listingLinks.inList(listing.id));
            } catch (caught) {
              const error = toAppError(caught);
              if (error.kind !== "state_changed") throw error;
              // Accepted or adopted meanwhile: explain, show the read-only state, don't retry.
              const fresh = error.details as { status?: CatStatus } | undefined;
              setLockedStatus(fresh?.status ?? "reserved");
              notify(`${error.message}. Your changes were not saved.`, "error");
            }
          }}
        />
      )}
    </Container>
  );
}
