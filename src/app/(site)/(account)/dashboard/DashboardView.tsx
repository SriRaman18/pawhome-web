"use client";

import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmptyRounded";
import ScheduleIcon from "@mui/icons-material/ScheduleRounded";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ButtonBase from "@mui/material/ButtonBase";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { CatPhoto } from "@/components/cats/CatPhoto";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountPage } from "@/components/layout/AccountPage";
import { myCatsApi, favouritesApi } from "@/lib/api/favourites";
import type { DashboardItem } from "@/lib/api/types";
import { myApplicationsApi, usersApi } from "@/lib/api/users";
import { useAuth } from "@/lib/auth/AuthProvider";
import { describeDashboardItem, type DashboardCard } from "@/lib/dashboard";
import { firstName } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { color } from "@/theme/tokens";

type Counts = { listings: number | null; applications: number | null; favourites: number | null };

/** Totals for the shortcut pills: one tiny request each (limit=1, we only read `total`). */
async function loadCounts(signal: AbortSignal): Promise<Counts> {
  const [listings, applications, favourites] = await Promise.allSettled([
    myCatsApi.list(1, 1, signal),
    myApplicationsApi.list({ limit: 1 }, signal),
    favouritesApi.list(1, 1, signal),
  ]);
  // A failed count just hides that number; the dashboard itself still works.
  const total = (result: PromiseSettledResult<{ pagination: { total: number } }>) =>
    result.status === "fulfilled" ? result.value.pagination.total : null;
  return { listings: total(listings), applications: total(applications), favourites: total(favourites) };
}

/**
 * /dashboard, as in the design: a greeting, shortcut pills, then two columns —
 * "Your turn" (things only you can move forward) and "Waiting on others".
 */
export function DashboardView() {
  const { user } = useAuth();
  // loadedAt: the moment the data arrived, used for "2 hours ago" (render must not read the clock).
  const dashboard = useApiResource("dashboard", (signal) =>
    usersApi.dashboard(signal).then((data) => ({ ...data, loadedAt: Date.now() })),
  );
  const counts = useApiResource("dashboard-counts", loadCounts);

  if (!user) return null; // Inside RequireAuth: the user is always known here.

  return (
    <AccountPage>
      <Box component="header" sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Typography variant="h2" component="h1">
            Welcome back, {firstName(user.fullName)}
          </Typography>
          <Typography color="text.secondary">
            Here is where every listing and adoption application stands today.
          </Typography>
        </Box>
        <Box component="nav" aria-label="Your account" sx={{ display: "flex", gap: 1.5, flexWrap: "wrap" }}>
          <ShortcutPill href="/dashboard/listings" label="My listings" count={counts.data?.listings} />
          {/* The count is GET /users/me/applications: applications you sent, so it opens that tab. */}
          <ShortcutPill
            href="/dashboard/applications?view=applicant"
            label="My applications"
            count={counts.data?.applications}
          />
          <ShortcutPill href="/dashboard/favourites" label="Favourites" count={counts.data?.favourites} />
          <ShortcutPill href="/profile" label="Profile" />
        </Box>
      </Box>

      {dashboard.error && !dashboard.data ? (
        <Card>
          <ErrorState error={dashboard.error} title="We couldn't load your dashboard" onRetry={dashboard.reload} />
        </Card>
      ) : (
        <Box
          sx={{
            display: "grid",
            gap: 4,
            alignItems: "start",
            gridTemplateColumns: { xs: "1fr", lg: "7fr 5fr" },
          }}
        >
          <DashboardSection
            id="your-turn"
            title="Your turn"
            tone="action"
            items={dashboard.data?.yourTurn}
            now={dashboard.data?.loadedAt ?? 0}
            emptyIcon={<CheckCircleOutlineIcon />}
            emptyTitle="You're all caught up"
            emptyText="Nothing needs your action right now. New applications and handover steps will appear here."
          />
          <DashboardSection
            id="waiting"
            title="Waiting on others"
            tone="neutral"
            items={dashboard.data?.waiting}
            now={dashboard.data?.loadedAt ?? 0}
            emptyIcon={<HourglassEmptyIcon />}
            emptyTitle="Nothing waiting on others"
            emptyText="When you apply for a cat or hand one over, you can follow it here."
          />
        </Box>
      )}
    </AccountPage>
  );
}

function ShortcutPill({ href, label, count }: { href: string; label: string; count?: number | null }) {
  return (
    <ButtonBase
      component={Link}
      href={href}
      sx={{
        gap: 1,
        height: 40,
        px: 2,
        borderRadius: "999px",
        border: `1px solid ${color.borderSubtle}`,
        bgcolor: color.white,
        color: color.charcoal,
        fontSize: 13,
        lineHeight: "18px",
        fontWeight: 600,
        transition: "border-color 150ms ease",
        "&:hover": { borderColor: color.borderStrong },
        "&:focus-visible": { outline: `2px solid ${color.terracottaHover}`, outlineOffset: 2 },
      }}
    >
      {label}
      {typeof count === "number" && (
        <Box
          component="span"
          sx={{ px: 1, borderRadius: "999px", bgcolor: color.cream, color: color.textMuted, fontSize: 12, lineHeight: "20px" }}
        >
          {count}
        </Box>
      )}
    </ButtonBase>
  );
}

function DashboardSection({
  id,
  title,
  tone,
  items,
  emptyIcon,
  emptyTitle,
  emptyText,
  now,
}: {
  id: string;
  title: string;
  tone: "action" | "neutral";
  /** undefined while loading */
  items: DashboardItem[] | undefined;
  emptyIcon: ReactNode;
  emptyTitle: string;
  emptyText: string;
  /** When the items were loaded (for relative times). */
  now: number;
}) {
  // Cards are worked out once per load, not on every render.
  const cards = useMemo<DashboardCard[] | undefined>(() => {
    if (!items) return undefined;
    return items.map((item) => describeDashboardItem(item, now));
  }, [items, now]);

  const action = tone === "action";

  return (
    <Box component="section" aria-labelledby={`${id}-title`} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
        <Typography id={`${id}-title`} variant="h4" component="h2">
          {title}
        </Typography>
        {cards && (
          <Box
            component="span"
            aria-label={`${cards.length} items`}
            sx={{
              px: 1.25,
              borderRadius: "999px",
              fontSize: 13,
              lineHeight: "24px",
              fontWeight: 600,
              bgcolor: action ? color.terracottaSoft : color.surfaceContainer,
              color: action ? color.terracottaHover : color.textMuted,
            }}
          >
            {cards.length}
          </Box>
        )}
      </Box>

      {!cards ? (
        <Box aria-busy="true" aria-label={`Loading ${title}`} sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          {[0, 1].map((index) => (
            <Skeleton key={index} variant="rounded" height={action ? 96 : 80} sx={{ borderRadius: "16px" }} />
          ))}
        </Box>
      ) : cards.length === 0 ? (
        <Card sx={{ p: 3, display: "flex", gap: 2, alignItems: "flex-start" }}>
          <Box
            aria-hidden
            sx={{
              width: 40,
              height: 40,
              flexShrink: 0,
              borderRadius: "50%",
              display: "grid",
              placeItems: "center",
              bgcolor: color.sageSoft,
              color: color.sageDeep,
            }}
          >
            {emptyIcon}
          </Box>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5 }}>
            <Typography variant="h6" component="p">
              {emptyTitle}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {emptyText}
            </Typography>
          </Box>
        </Card>
      ) : (
        <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 1.5 }}>
          {cards.map((card) => (
            <Box component="li" key={card.key}>
              {action ? <YourTurnCard card={card} /> : <WaitingCard card={card} />}
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

function Thumb({ card, width, height }: { card: DashboardCard; width: number; height: number }) {
  return (
    <Box
      sx={{
        position: "relative",
        width,
        height,
        flexShrink: 0,
        borderRadius: "8px",
        overflow: "hidden",
        border: `1px solid ${color.borderSubtle}`,
      }}
    >
      <CatPhoto url={card.photoUrl} alt={card.photoAlt} sizes={`${width}px`} />
    </Box>
  );
}

/**
 * On phones the text keeps the whole width beside the photo (`besidePhoto` = photo +
 * gap), so the card wraps and the button moves to its own line under the text.
 */
function CardText({ card, waiting, besidePhoto }: { card: DashboardCard; waiting?: boolean; besidePhoto: number }) {
  return (
    <Box
      sx={{
        flex: { xs: `1 1 calc(100% - ${besidePhoto}px)`, sm: 1 },
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        gap: 0.25,
      }}
    >
      <Typography
        variant="overline"
        sx={{ color: card.urgent ? color.urgent : color.textMuted, lineHeight: "16px" }}
        noWrap
      >
        {card.overline}
      </Typography>
      <Typography variant="h6" component="h3">
        {card.title}
      </Typography>
      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ display: "flex", alignItems: "center", gap: 0.5 }}
      >
        {waiting && <ScheduleIcon aria-hidden sx={{ fontSize: 14 }} />}
        {card.meta}
      </Typography>
    </Box>
  );
}

const pillButtonSx = { borderRadius: "999px", minHeight: 36, px: 2, fontSize: 13, lineHeight: "18px", flexShrink: 0 };

function YourTurnCard({ card }: { card: DashboardCard }) {
  return (
    <Card
      sx={{
        p: 2,
        display: "flex",
        alignItems: "center",
        gap: 2,
        flexWrap: { xs: "wrap", sm: "nowrap" },
        borderLeft: `4px solid ${card.urgent ? color.urgent : color.terracotta}`,
      }}
    >
      <Thumb card={card} width={64} height={56} />
      <CardText card={card} besidePhoto={80} />
      <Button component={Link} href={card.href} variant="contained" sx={{ ...pillButtonSx, ml: { xs: "80px", sm: 0 } }}>
        {card.actionLabel}
      </Button>
    </Card>
  );
}

function WaitingCard({ card }: { card: DashboardCard }) {
  return (
    <Card sx={{ p: 2, display: "flex", alignItems: "center", gap: 2, flexWrap: { xs: "wrap", sm: "nowrap" } }}>
      <Thumb card={card} width={56} height={48} />
      <CardText card={card} waiting besidePhoto={72} />
      <Button
        component={Link}
        href={card.href}
        variant="outlined"
        color="inherit"
        sx={{ ...pillButtonSx, ml: { xs: "72px", sm: 0 } }}
      >
        View
      </Button>
    </Card>
  );
}
