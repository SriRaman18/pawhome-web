"use client";

import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useSavedCats } from "@/lib/favourites/SavedCatsProvider";
import { color } from "@/theme/tokens";

/**
 * The round heart on a cat card.
 *
 * - Guests see an empty heart; clicking it sends them to login (then back here).
 * - Logged-in users see it once their saved list has loaded, filled when saved.
 * - It never appears on the user's own cats (the API refuses to save those).
 */
export function SaveCatHeart({ catId, name }: { catId: string; name: string }) {
  const { status } = useAuth();
  const saved = useSavedCats();

  if (status === "loading") return null;
  if (status === "authenticated" && (!saved.isReady || saved.isOwn(catId))) return null;

  const isSaved = status === "authenticated" && saved.isSaved(catId);
  return (
    <IconButton
      aria-label={isSaved ? `Remove ${name} from saved cats` : `Save ${name}`}
      aria-pressed={isSaved}
      disabled={saved.isPending(catId)}
      onClick={() => void saved.toggle(catId, name, isSaved)}
      sx={{
        width: 36,
        height: 36,
        bgcolor: "#FFFFFF",
        border: "1px solid",
        borderColor: "divider",
        color: isSaved ? color.terracotta : color.charcoal,
        "&:hover": { bgcolor: "#FFFFFF", color: color.terracotta },
        "&.Mui-disabled": { bgcolor: "#FFFFFF", color: color.terracotta },
        "& svg": { fontSize: 20 },
      }}
    >
      {isSaved ? <FavoriteIcon /> : <FavoriteBorderIcon />}
    </IconButton>
  );
}

/**
 * "Save to favourites" on the cat details page (secondary button from the design).
 * The details response says whether the cat is saved; the page keeps that value and
 * updates it through `onChange` with the result of each toggle. Guests are sent to login.
 */
export function SaveCatButton({
  catId,
  name,
  isSaved,
  onChange,
}: {
  catId: string;
  name: string;
  isSaved: boolean;
  onChange: (saved: boolean) => void;
}) {
  const saved = useSavedCats();
  return (
    <Button
      variant="outlined"
      color="inherit"
      fullWidth
      aria-pressed={isSaved}
      disabled={saved.isPending(catId)}
      startIcon={isSaved ? <FavoriteIcon sx={{ color: color.terracotta }} /> : <FavoriteBorderIcon />}
      onClick={async () => onChange(await saved.toggle(catId, name, isSaved))}
      sx={{ minHeight: 46, borderColor: color.borderSubtle }}
    >
      {isSaved ? "Saved to favourites" : "Save to favourites"}
    </Button>
  );
}
