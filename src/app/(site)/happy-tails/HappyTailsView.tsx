"use client";

import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Container from "@mui/material/Container";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { HappyTailCard } from "@/components/happyTails/HappyTailCard";
import { toAppError } from "@/lib/api/errors";
import { happyTailsApi, statsApi } from "@/lib/api/public";
import type { HappyTail } from "@/lib/api/types";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { useNotify } from "@/lib/notify/NotifyProvider";
import { color } from "@/theme/tokens";

const PAGE_SIZE = 12;
const grid = {
  display: "grid",
  gap: 3,
  gridTemplateColumns: { xs: "1fr", md: "1fr 1fr", lg: "repeat(3, 1fr)" },
  alignItems: "stretch",
} as const;
const cardSizes = "(max-width: 900px) 100vw, (max-width: 1200px) 50vw, 400px";

/**
 * "Happy Tails": the design's header (completed-adoptions badge, title, intro) and a
 * grid of published stories, newest first, 12 at a time with "Show more stories".
 * The badge uses GET /stats; the backend hides numbers below 10, so then it is left out.
 */
export function HappyTailsView() {
  const firstPage = useApiResource("happy-tails:1", (signal) => happyTailsApi.list({ page: 1, limit: PAGE_SIZE }, signal));
  const stats = useApiResource("stats", (signal) => statsApi.get(signal));
  // Pages after the first, added by "Show more stories".
  const [more, setMore] = useState<{ items: HappyTail[]; page: number }>({ items: [], page: 1 });
  const [loadingMore, setLoadingMore] = useState(false);
  const notify = useNotify();

  const adopted = stats.data?.catsAdopted ?? null;
  const totalPages = firstPage.data?.pagination.totalPages ?? 1;
  // A story could appear twice if new ones were published between pages: keep the first.
  const items = [...(firstPage.data?.items ?? []), ...more.items].filter(
    (tail, index, all) => all.findIndex((other) => other.id === tail.id) === index,
  );

  async function loadMore() {
    setLoadingMore(true);
    try {
      const next = await happyTailsApi.list({ page: more.page + 1, limit: PAGE_SIZE });
      setMore((previous) => ({ items: [...previous.items, ...next.items], page: previous.page + 1 }));
    } catch (caught) {
      notify(toAppError(caught).message, "error");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <Container maxWidth="lg" sx={{ py: 6, display: "flex", flexDirection: "column", gap: 4 }}>
      <Box sx={{ maxWidth: 672, display: "flex", flexDirection: "column", gap: 1 }}>
        {adopted !== null && (
          <Box
            sx={{
              alignSelf: "flex-start",
              display: "inline-flex",
              alignItems: "center",
              gap: 0.75,
              px: 1.5,
              py: 0.5,
              borderRadius: "999px",
              bgcolor: color.successContainer,
              color: color.success,
              "& svg": { fontSize: 18 },
            }}
          >
            <VerifiedOutlinedIcon aria-hidden />
            <Typography variant="labelMedium" component="span">
              {adopted.toLocaleString("en-IN")} completed adoptions
            </Typography>
          </Box>
        )}
        <Typography variant="h2" component="h1">
          Happy Tails
        </Typography>
        <Typography variant="bodyLarge" color="text.secondary" sx={{ textWrap: "pretty" }}>
          Real stories shared after completed adoptions—celebrating each cat&apos;s new chapter while respecting
          everyone&apos;s privacy.
        </Typography>
      </Box>

      {firstPage.error && !firstPage.data ? (
        <Card>
          <ErrorState error={firstPage.error} onRetry={firstPage.reload} />
        </Card>
      ) : !firstPage.data ? (
        <Box role="status" aria-label="Loading stories" sx={grid}>
          {Array.from({ length: 3 }, (_, index) => (
            <Card key={index}>
              <Skeleton variant="rectangular" sx={{ aspectRatio: "4 / 3", height: "auto" }} />
              <Box sx={{ p: 3 }}>
                <Skeleton width="40%" />
                <Skeleton width="25%" />
                <Skeleton />
                <Skeleton />
              </Box>
            </Card>
          ))}
        </Box>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title="No stories yet"
            description="When an adoption is completed, the cat's original caregiver can share a short story here."
            action={
              <Button component={Link} href="/cats" variant="contained">
                Explore cats
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Box component="ul" sx={{ ...grid, listStyle: "none", m: 0, p: 0 }}>
            {items.map((tail) => (
              <li key={tail.id}>
                <HappyTailCard tail={tail} sizes={cardSizes} />
              </li>
            ))}
          </Box>
          {more.page < totalPages && (
            <Box sx={{ display: "flex", justifyContent: "center" }}>
              <Button variant="outlined" color="inherit" loading={loadingMore} onClick={() => void loadMore()}>
                Show more stories
              </Button>
            </Box>
          )}
        </>
      )}
    </Container>
  );
}
