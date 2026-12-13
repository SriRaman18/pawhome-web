"use client";

import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import ScheduleIcon from "@mui/icons-material/Schedule";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";
import { StatusChip } from "@/components/common/StatusChip";
import type { CatCard as CatCardData } from "@/lib/api/types";
import { GENDER_LABEL, catName, catSummaryLine, formatShortDate, placeLabel } from "@/lib/format";
import { CAT_STATUS_DISPLAY } from "@/lib/status";
import { color, photoAspectRatio, radius } from "@/theme/tokens";
import { CatPhoto } from "./CatPhoto";
import { SaveCatHeart } from "./SaveCatButton";

/**
 * A cat in a grid (Explore, Home, Similar cats), following the Stitch card:
 * photo (4:3.4) with the status chip and heart, then name + gender, summary line,
 * a meta line, and, for urgent cats, a "Needs a home by …" band at the bottom.
 *
 * The whole card is one link to the details page. The heart sits on top of the
 * photo but is NOT inside the link (a button inside a link is invalid HTML and
 * confuses screen readers), so it is positioned over the card instead.
 */
export function CatCard({
  cat,
  meta = "listed",
  sizes = "(max-width: 900px) 100vw, (max-width: 1200px) 50vw, 400px",
  preload = false,
}: {
  cat: CatCardData;
  /** "listed": "Listed 4 Dec · Portland, OR". "location": a pin + "Portland, OR" (urgent band on Home). */
  meta?: "listed" | "location";
  sizes?: string;
  preload?: boolean;
}) {
  const name = catName(cat.name);
  const status = CAT_STATUS_DISPLAY[cat.status];

  return (
    <Card
      component="article"
      sx={{
        position: "relative",
        height: "100%",
        transition: "border-color 120ms ease-out",
        "&:hover, &:focus-within": { borderColor: color.borderStrong },
      }}
    >
      <Box
        component={Link}
        href={`/cats/${cat.id}`}
        sx={{
          color: "inherit",
          textDecoration: "none",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          "&:focus-visible": { outline: `2px solid ${color.terracotta}`, outlineOffset: -2, borderRadius: `${radius.lg}px` },
        }}
      >
        <Box sx={{ position: "relative", aspectRatio: photoAspectRatio, bgcolor: color.surfaceContainer }}>
          <CatPhoto url={cat.photos[0]?.url} alt={`Photo of ${name}`} sizes={sizes} preload={preload} />
          <Box sx={{ position: "absolute", top: 12, left: 12 }}>
            <StatusChip size="small" label={status.label} tone={status.tone} />
          </Box>
        </Box>

        <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 0.5, flexGrow: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
            <Typography variant="h5" component="h3" noWrap>
              {name}
            </Typography>
            {cat.gender !== "unknown" && (
              <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>
                {GENDER_LABEL[cat.gender]}
              </Typography>
            )}
          </Box>
          <Typography variant="body2" color="text.secondary">
            {catSummaryLine(cat)}
          </Typography>
          {meta === "location" ? (
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
            >
              <LocationOnOutlinedIcon aria-hidden sx={{ fontSize: 13 }} />
              {placeLabel(cat.location)}
            </Typography>
          ) : (
            <Typography variant="caption" color="text.secondary">
              Listed {formatShortDate(cat.listedAt)} · {placeLabel(cat.location)}
            </Typography>
          )}
        </Box>

        {cat.urgencyActive && cat.urgency && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.75,
              px: 2,
              py: 1,
              bgcolor: color.urgentContainer,
              color: color.urgent,
              fontSize: 12,
              lineHeight: "16px",
              fontWeight: 500,
              letterSpacing: "0.2px",
            }}
          >
            <ScheduleIcon aria-hidden sx={{ fontSize: 15 }} />
            Needs a home by {formatShortDate(cat.urgency.expiresAt)}
          </Box>
        )}
      </Box>

      <Box sx={{ position: "absolute", top: 12, right: 12 }}>
        <SaveCatHeart catId={cat.id} name={name} />
      </Box>
    </Card>
  );
}

/** Loading placeholder in the design's skeleton style (padded card, rounded photo, two bars). */
export function CatCardSkeleton() {
  return (
    <Card aria-hidden sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2, height: "100%" }}>
      <Box sx={{ aspectRatio: photoAspectRatio, borderRadius: `${radius.md}px`, bgcolor: color.surfaceContainer }} />
      <Box sx={{ height: 20, width: "50%", borderRadius: `${radius.sm}px`, bgcolor: color.surfaceContainer }} />
      <Box sx={{ height: 16, width: "75%", borderRadius: `${radius.sm}px`, bgcolor: color.cream }} />
    </Card>
  );
}

/**
 * Responsive grid for cat cards, 24px gaps.
 * "home": 1 column, then 3 from md (Home sections). "explore": 1 / 2 (md) / 3 (lg).
 * "similar": 1 / 2 / 4.
 */
export function CatGrid({
  children,
  layout = "explore",
  label,
}: {
  children: ReactNode;
  layout?: "home" | "explore" | "similar";
  label?: string;
}) {
  const columns = {
    home: { xs: "1fr", md: "repeat(3, minmax(0, 1fr))" },
    explore: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" },
    similar: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))" },
  }[layout];
  return (
    <Box
      component="ul"
      aria-label={label}
      sx={{ listStyle: "none", m: 0, p: 0, display: "grid", gap: 3, gridTemplateColumns: columns, "& > li": { minWidth: 0 } }}
    >
      {children}
    </Box>
  );
}

export function CatGridSkeleton({ count = 3, layout = "explore" }: { count?: number; layout?: "home" | "explore" | "similar" }) {
  return (
    <Box role="status" aria-label="Loading cats">
      <CatGrid layout={layout}>
        {Array.from({ length: count }, (_, index) => (
          <li key={index}>
            <CatCardSkeleton />
          </li>
        ))}
      </CatGrid>
    </Box>
  );
}
