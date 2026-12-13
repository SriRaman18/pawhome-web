"use client";

import AddIcon from "@mui/icons-material/AddRounded";
import PetsIcon from "@mui/icons-material/Pets";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Skeleton from "@mui/material/Skeleton";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CatPhoto } from "@/components/cats/CatPhoto";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { AccountPage } from "@/components/layout/AccountPage";
import { toAppError } from "@/lib/api/errors";
import { collectAll, myCatsApi } from "@/lib/api/favourites";
import { listingsApi } from "@/lib/api/listings";
import type { OwnerCat } from "@/lib/api/types";
import { catName, exactAge, formatMemberSince, placeLabel } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { listingLinks } from "@/lib/listings";
import { useNotify } from "@/lib/notify/NotifyProvider";
import { color, statusTone, type StatusToneName } from "@/theme/tokens";

type TabKey = "all" | "available" | "reserved" | "adopted";
const TABS: { key: TabKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "available", label: "Available" },
  { key: "reserved", label: "Reserved" },
  { key: "adopted", label: "Adopted" },
];

type PendingAction = { kind: "remove" | "reopen"; cat: OwnerCat };

/**
 * /dashboard/listings: every listing you own (not removed ones), newest first.
 *
 * All pages are loaded once (people own a handful of cats) and the status tabs filter
 * them here, so switching tabs is instant and the counts are exact.
 * Every button comes from the listing's `allowedActions` / `needsDecision`.
 */
export function MyListingsView() {
  const listings = useApiResource("my-listings", (signal) =>
    collectAll((page) => myCatsApi.list(page, 50, signal), (cat) => cat),
  );
  const [tab, setTab] = useState<TabKey>("all");
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const notify = useNotify();

  const cats = listings.data;
  const counts = useMemo(() => {
    const result: Record<TabKey, number> = { all: 0, available: 0, reserved: 0, adopted: 0 };
    for (const cat of cats ?? []) {
      result.all += 1;
      result[cat.status] += 1;
    }
    return result;
  }, [cats]);
  const visible = (cats ?? []).filter((cat) => tab === "all" || cat.status === tab);

  /** Put the backend's fresh copy of one listing into the list. */
  const replaceCat = (fresh: OwnerCat) => {
    if (cats) listings.setData(cats.map((cat) => (cat.id === fresh.id ? fresh : cat)));
  };
  const dropCat = (catId: string) => {
    if (cats) listings.setData(cats.filter((cat) => cat.id !== catId));
  };

  async function runPending() {
    if (!pending) return;
    const { kind, cat } = pending;
    const name = catName(cat.name);
    setIsRunning(true);
    setDialogError(null);
    try {
      if (kind === "remove") {
        await listingsApi.remove(cat.id);
        dropCat(cat.id);
        notify(`${name}'s listing was removed`);
      } else {
        replaceCat(await listingsApi.reopen(cat.id));
        notify(`${name} is available for adoption again`);
      }
      setPending(null);
    } catch (caught) {
      const error = toAppError(caught);
      if (error.kind === "state_changed") {
        // Something changed meanwhile (e.g. an application was accepted). Show the
        // listing as it is now and explain; don't try again automatically.
        if (error.details && typeof error.details === "object") replaceCat(error.details as OwnerCat);
        setPending(null);
        notify(`${error.message}. The listing has been refreshed.`, "error");
      } else if (error.kind === "not_found") {
        dropCat(cat.id);
        setPending(null);
        notify(`${name}'s listing no longer exists.`, "error");
      } else {
        setDialogError(error.message);
      }
    } finally {
      setIsRunning(false);
    }
  }

  const openDialog = (action: PendingAction) => {
    setDialogError(null);
    setPending(action);
  };

  return (
    <AccountPage>
      <Box
        component="header"
        sx={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 2 }}
      >
        <Box>
          <Typography variant="h2" component="h1">
            My listings
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            Manage your available, reserved, and adopted cat profiles.
          </Typography>
        </Box>
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 3, mt: -1 }}>
        <Tabs
          value={tab}
          onChange={(_event, value: TabKey) => setTab(value)}
          aria-label="Listing status"
          variant="scrollable"
          scrollButtons={false}
          sx={{
            "& .MuiTabs-indicator": { height: 2, borderRadius: 0, backgroundColor: color.terracottaHover },
            "& .MuiTabs-list, & .MuiTabs-flexContainer": { gap: 3 },
          }}
        >
          {TABS.map(({ key, label }) => (
            <Tab
              key={key}
              value={key}
              label={cats ? `${label} (${counts[key]})` : label}
              disableRipple
              sx={{
                px: 0.5,
                minWidth: 0,
                "&.Mui-selected": { color: color.terracottaHover },
                "&:hover": { color: color.charcoal },
              }}
            />
          ))}
        </Tabs>

        {listings.error && !cats ? (
          <Card>
            <ErrorState error={listings.error} title="We couldn't load your listings" onRetry={listings.reload} />
          </Card>
        ) : !cats ? (
          <Box aria-busy="true" aria-label="Loading listings" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} variant="rounded" height={128} sx={{ borderRadius: "20px" }} />
            ))}
          </Box>
        ) : cats.length === 0 ? (
          <EmptyState
            icon={<PetsIcon />}
            title="You haven't listed a cat yet"
            description="Create a listing with photos and a few details. People nearby can then apply to adopt."
            action={
              <Button component={Link} href={listingLinks.create} variant="contained" startIcon={<AddIcon />}>
                List a cat
              </Button>
            }
          />
        ) : visible.length === 0 ? (
          <Typography color="text.secondary" sx={{ py: 4, textAlign: "center" }}>
            No {tab} listings right now.
          </Typography>
        ) : (
          <Box component="ul" sx={{ listStyle: "none", m: 0, p: 0, display: "flex", flexDirection: "column", gap: 2 }}>
            {visible.map((cat) => (
              <Box component="li" key={cat.id} id={`listing-${cat.id}`} sx={{ scrollMarginTop: 96 }}>
                <ListingRow
                  cat={cat}
                  onRemove={() => openDialog({ kind: "remove", cat })}
                  onReopen={() => openDialog({ kind: "reopen", cat })}
                />
              </Box>
            ))}
          </Box>
        )}
      </Box>

      <ConfirmDialog
        open={pending?.kind === "remove"}
        title={`Remove ${pending ? catName(pending.cat.name) : ""}'s listing?`}
        confirmLabel="Remove listing"
        cancelLabel="Keep listing"
        destructive
        isPending={isRunning}
        error={dialogError}
        onConfirm={runPending}
        onClose={() => setPending(null)}
      >
        {pending && removeConsequence(pending.cat)}
      </ConfirmDialog>

      <ConfirmDialog
        open={pending?.kind === "reopen"}
        title={`Reopen ${pending ? catName(pending.cat.name) : ""}'s listing?`}
        confirmLabel="Reopen listing"
        cancelLabel="Not now"
        isPending={isRunning}
        error={dialogError}
        onConfirm={runPending}
        onClose={() => setPending(null)}
      >
        {pending &&
          `${catName(pending.cat.name)} will be available again and appear in search. Applications that were declined earlier stay declined.`}
      </ConfirmDialog>
    </AccountPage>
  );
}

function removeConsequence(cat: OwnerCat): string {
  const name = catName(cat.name);
  const pendingCount = cat.pendingApplications ?? 0;
  const applications =
    pendingCount > 0
      ? ` The ${pendingCount === 1 ? "pending application" : `${pendingCount} pending applications`} will be declined automatically.`
      : "";
  return `${name} will no longer appear on PawHome.${applications} This can't be undone.`;
}

// ---------- One listing ----------

type RowLook = {
  chip: { label: string; tone: StatusToneName };
  background: string;
  meta: string;
  note?: string;
  /** Reserved after a cancelled arrangement: the row turns brick-red. */
  decision: boolean;
};

function describeRow(cat: OwnerCat): RowLook {
  const name = catName(cat.name);
  const age = exactAge(cat.age);
  const pendingCount = cat.pendingApplications ?? 0;

  if (cat.needsDecision) {
    return {
      chip: { label: "Reserved · Action required", tone: "warning" },
      background: color.urgentContainer,
      meta: `The accepted arrangement was cancelled. Choose whether to reopen ${name}'s listing or remove it.`,
      decision: true,
    };
  }
  if (cat.status === "reserved") {
    return {
      chip: { label: "Reserved", tone: "warning" },
      background: color.white,
      meta: [cat.breed, age, "Active accepted arrangement"].filter(Boolean).join(" · "),
      note: "Listing is read-only while an accepted application is active.",
      decision: false,
    };
  }
  if (cat.status === "adopted") {
    const story = !cat.happyTail
      ? "No Happy Tails story yet"
      : cat.happyTail.isPublished
        ? "Happy Tails story published"
        : "Happy Tails story not published";
    return {
      chip: { label: "Adopted · Read-only", tone: "adopted" },
      background: color.cream,
      meta: [cat.breed, cat.adoptedAt ? `Completed ${formatMemberSince(cat.adoptedAt)}` : null, story]
        .filter(Boolean)
        .join(" · "),
      decision: false,
    };
  }
  return {
    chip: { label: "Available", tone: "success" },
    background: color.white,
    meta: [
      cat.breed,
      age,
      placeLabel(cat.location),
      `${pendingCount} pending ${pendingCount === 1 ? "application" : "applications"}`,
    ]
      .filter(Boolean)
      .join(" · "),
    decision: false,
  };
}

const pill = { borderRadius: "999px", minHeight: 40, px: 2, whiteSpace: "nowrap" } as const;
const outlinedPill = {
  ...pill,
  bgcolor: color.white,
  borderColor: color.borderSubtle,
  color: color.charcoal,
  "&:hover": { bgcolor: color.cream, borderColor: color.borderStrong },
} as const;

function ListingRow({ cat, onRemove, onReopen }: { cat: OwnerCat; onRemove: () => void; onReopen: () => void }) {
  const look = describeRow(cat);
  const name = catName(cat.name);
  const tone = statusTone[look.chip.tone];
  const { edit, delete: canDelete, reopen } = cat.allowedActions;

  return (
    <Card
      component="article"
      aria-labelledby={`listing-${cat.id}-name`}
      sx={{
        p: 3,
        bgcolor: look.background,
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        alignItems: { md: "center" },
        justifyContent: "space-between",
        gap: 3,
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
        <Box
          component={Link}
          href={`/cats/${encodeURIComponent(cat.id)}`}
          aria-label={`View ${name}'s public page`}
          sx={{
            position: "relative",
            width: 96,
            height: 80,
            flexShrink: 0,
            borderRadius: "12px",
            overflow: "hidden",
            border: `1px solid ${color.borderSubtle}`,
          }}
        >
          <CatPhoto url={cat.photos[0]?.url} alt={name} sizes="96px" />
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.5, minWidth: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
            <Typography
              id={`listing-${cat.id}-name`}
              variant="h5"
              component="h2"
              sx={{ color: look.decision ? color.urgent : color.charcoal }}
            >
              {name}
            </Typography>
            <Box
              component="span"
              sx={{
                px: 1.25,
                py: 0.25,
                borderRadius: "999px",
                bgcolor: look.decision ? statusTone.warning.container : tone.container,
                color: tone.main,
                fontSize: 12,
                lineHeight: "16px",
                fontWeight: 500,
                letterSpacing: "0.2px",
              }}
            >
              {look.chip.label}
            </Box>
          </Box>
          <Typography sx={{ color: look.decision ? color.urgent : color.textMuted }}>{look.meta}</Typography>
          {look.note && (
            <Typography variant="caption" color="text.secondary">
              {look.note}
            </Typography>
          )}
        </Box>
      </Box>

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, flexShrink: 0 }}>
        {cat.needsDecision ? (
          <>
            {canDelete && (
              <Button variant="outlined" onClick={onRemove} sx={{ ...outlinedPill, color: color.error }}>
                Remove listing
              </Button>
            )}
            {reopen && (
              <Button
                variant="contained"
                onClick={onReopen}
                sx={{ ...pill, bgcolor: color.sageDeep, "&:hover": { bgcolor: "#3F5A3C" } }}
              >
                Reopen listing
              </Button>
            )}
          </>
        ) : cat.status === "reserved" ? (
          <Button component={Link} href={listingLinks.applications(cat.id)} variant="contained" sx={pill}>
            Manage handover
          </Button>
        ) : cat.status === "adopted" ? (
          <Button component={Link} href={listingLinks.story(cat.id)} variant="outlined" sx={outlinedPill}>
            Manage Happy Tails story
          </Button>
        ) : (
          <>
            <Button component={Link} href={listingLinks.applications(cat.id)} variant="outlined" sx={outlinedPill}>
              View applications
            </Button>
            {edit && (
              <Button component={Link} href={listingLinks.edit(cat.id)} variant="outlined" sx={outlinedPill}>
                Edit listing
              </Button>
            )}
            {canDelete && (
              <Button
                onClick={onRemove}
                sx={{
                  ...pill,
                  bgcolor: color.errorContainer,
                  color: color.error,
                  "&:hover": { bgcolor: "#F7D2C7" },
                }}
              >
                Remove
              </Button>
            )}
          </>
        )}
      </Box>
    </Card>
  );
}
