"use client";

import FavoriteIcon from "@mui/icons-material/Favorite";
import PetsIcon from "@mui/icons-material/Pets";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import IconButton from "@mui/material/IconButton";
import MuiLink from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useState } from "react";
import { CatPhoto } from "@/components/cats/CatPhoto";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { StatusChip } from "@/components/common/StatusChip";
import { AccountPage } from "@/components/layout/AccountPage";
import { collectAll, favouritesApi } from "@/lib/api/favourites";
import type { FavouriteItem } from "@/lib/api/types";
import { useSavedCats } from "@/lib/favourites/SavedCatsProvider";
import { GENDER_LABEL, catName, catSummaryLine, formatAdoptionMonth, placeLabel } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { CAT_STATUS_DISPLAY, URGENT_DISPLAY } from "@/lib/status";
import { color, photoAspectRatio } from "@/theme/tokens";

const grid = {
  display: "grid",
  gap: 3,
  gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(4, 1fr)" },
  alignItems: "stretch",
  listStyle: "none",
  m: 0,
  p: 0,
} as const;

const linkSx = { fontSize: 13, fontWeight: 600, color: color.terracottaHover, alignSelf: "flex-start" } as const;

/**
 * "Saved favourites": every cat you saved, newest first, with its current status.
 * GET /users/me/favourites keeps cats that were reserved, adopted or removed, so the
 * user can see what happened and tidy the list. Removing goes through the shared
 * saved-cats list (SavedCatsProvider), so hearts elsewhere update too.
 */
export function FavouritesView() {
  const favourites = useApiResource("favourites:all", (signal) =>
    collectAll((page) => favouritesApi.list(page, undefined, signal), (item) => item),
  );
  // Cats removed on this page, hidden at once without reloading the list.
  const [removed, setRemoved] = useState<Set<string>>(new Set());
  const saved = useSavedCats();

  async function remove(item: FavouriteItem) {
    const stillSaved = await saved.toggle(item.catId, displayName(item), true);
    if (!stillSaved) setRemoved((previous) => new Set(previous).add(item.catId));
  }

  const items = (favourites.data ?? []).filter((item) => !removed.has(item.catId));

  return (
    <AccountPage>
      <Box>
        <Typography variant="h2" component="h1">
          Saved favourites
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Cats you saved while exploring, including their current adoption status.
        </Typography>
      </Box>

      {favourites.error && !favourites.data ? (
        <Card>
          <ErrorState error={favourites.error} onRetry={favourites.reload} />
        </Card>
      ) : !favourites.data ? (
        <Box role="status" aria-label="Loading saved cats" sx={grid}>
          {Array.from({ length: 4 }, (_, index) => (
            <Card key={index}>
              <Skeleton variant="rectangular" sx={{ aspectRatio: photoAspectRatio, height: "auto" }} />
              <Box sx={{ p: 2 }}>
                <Skeleton width="50%" />
                <Skeleton width="70%" />
              </Box>
            </Card>
          ))}
        </Box>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title="No saved cats yet"
            description="Tap the heart on any cat while exploring to keep them here."
            action={
              <Button component={Link} href="/cats" variant="contained">
                Explore cats
              </Button>
            }
          />
        </Card>
      ) : (
        <Box component="ul" sx={grid}>
          {items.map((item) => (
            <li key={item.catId}>
              <FavouriteCard item={item} pending={saved.isPending(item.catId)} onRemove={() => void remove(item)} />
            </li>
          ))}
        </Box>
      )}
    </AccountPage>
  );
}

function displayName(item: FavouriteItem): string {
  return item.cat ? catName(item.cat.name) : "This cat";
}

function FavouriteCard({ item, pending, onRemove }: { item: FavouriteItem; pending: boolean; onRemove: () => void }) {
  const name = displayName(item);
  const { cat, availability } = item;

  // Removed (or its owner's account was closed): no photo, a note, and a way to tidy up.
  if (availability === "removed" || !cat) {
    return (
      <Card component="article" sx={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <Box
          sx={{
            aspectRatio: photoAspectRatio,
            bgcolor: color.surfaceContainer,
            color: color.textMuted,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 0.75,
            px: 2,
            textAlign: "center",
          }}
        >
          <PetsIcon aria-hidden sx={{ fontSize: 32 }} />
          <Typography variant="labelMedium">Listing no longer available</Typography>
        </Box>
        <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 0.5, flex: 1 }}>
          <Typography variant="h5" component="h2" noWrap>
            {cat ? name : "A saved cat"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            The owner removed this listing. You can remove it from your favourites.
          </Typography>
        </Box>
        <Box sx={{ px: 2, pb: 2 }}>
          <MuiLink component="button" type="button" underline="hover" disabled={pending} onClick={onRemove} sx={linkSx}>
            Remove from favourites
          </MuiLink>
        </Box>
      </Card>
    );
  }

  const adopted = availability === "adopted";
  const chip = cat.urgencyActive ? URGENT_DISPLAY : CAT_STATUS_DISPLAY[availability];

  return (
    <Card
      component="article"
      sx={{ height: "100%", display: "flex", flexDirection: "column", ...(adopted && { bgcolor: color.cream }) }}
    >
      <Box sx={{ position: "relative", aspectRatio: photoAspectRatio, bgcolor: color.surfaceContainer }}>
        <Box sx={{ position: "absolute", inset: 0, ...(adopted && { opacity: 0.9 }) }}>
          <CatPhoto url={cat.photo?.url} alt={`Photo of ${name}`} sizes="(max-width: 600px) 100vw, (max-width: 1200px) 50vw, 300px" />
        </Box>
        <Box sx={{ position: "absolute", top: 12, left: 12 }}>
          <StatusChip size="small" label={chip.label} tone={chip.tone} overlay />
        </Box>
        <IconButton
          aria-label={`Remove ${name} from favourites`}
          disabled={pending}
          onClick={onRemove}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            width: 36,
            height: 36,
            bgcolor: color.white,
            border: `1px solid ${color.borderSubtle}`,
            color: color.terracottaHover,
            "&:hover": { bgcolor: color.white },
            "&.Mui-disabled": { bgcolor: color.white, color: color.terracottaHover },
            "& svg": { fontSize: 20 },
          }}
        >
          <FavoriteIcon />
        </IconButton>
      </Box>

      <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 0.5, flex: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
          <Typography variant="h5" component="h2" noWrap>
            {name}
          </Typography>
          {cat.gender !== "unknown" && (
            <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
              {GENDER_LABEL[cat.gender]}
            </Typography>
          )}
        </Box>
        <Typography variant="body2" color="text.secondary">
          {adopted
            ? cat.adoptionMonth
              ? `Adopted in ${formatAdoptionMonth(cat.adoptionMonth)}`
              : "Adopted"
            : catSummaryLine(cat)}
        </Typography>
        {!adopted && (
          <Typography variant="caption" color="text.secondary">
            {placeLabel(cat.location)}
          </Typography>
        )}
      </Box>

      <Box sx={{ px: 2, pb: 2 }}>
        {adopted ? (
          // Adopted listings are private to the caregiver and adopter, so there is no profile to open.
          <MuiLink component="button" type="button" underline="hover" disabled={pending} onClick={onRemove} sx={linkSx}>
            Remove from favourites
          </MuiLink>
        ) : (
          <MuiLink component={Link} href={`/cats/${item.catId}`} underline="hover" sx={linkSx}>
            View profile
          </MuiLink>
        )}
      </Box>
    </Card>
  );
}
