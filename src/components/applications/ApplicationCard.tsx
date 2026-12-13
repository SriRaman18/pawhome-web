"use client";

import CallIcon from "@mui/icons-material/CallOutlined";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import MuiLink from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useState } from "react";
import { CatPhoto } from "@/components/cats/CatPhoto";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { applicationsApi } from "@/lib/api/applications";
import { toAppError } from "@/lib/api/errors";
import type { ApplicantCounterpart, ApplicationDetail, ApplicationSummary } from "@/lib/api/types";
import {
  actionsFor,
  arrangementBanner,
  cardMeta,
  cardTitle,
  formatEventTime,
  isActive,
  statusChip,
  timelineText,
  trackerSteps,
  type ActionSpec,
} from "@/lib/applications";
import { catName } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { listingLinks } from "@/lib/listings";
import { useNotify } from "@/lib/notify/NotifyProvider";
import { formatIndianPhone } from "@/lib/validation/account";
import { color, statusTone } from "@/theme/tokens";
import { AdoptionTracker } from "./AdoptionTracker";

const pill = { borderRadius: "999px", minHeight: 40, px: 2, whiteSpace: "nowrap" } as const;
const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

export const applicationHref = (applicationId: string) => `/applications/${encodeURIComponent(applicationId)}`;

function isDetailed(application: ApplicationSummary): application is ApplicationDetail {
  return "answers" in application;
}

/**
 * One application, as in the "Applications & adoption progress" design: header with the
 * cat photo, title, status chip and the allowed action buttons; the progress tracker;
 * then (for open applications) the answers, the latest event and an explanation banner.
 *
 * - `variant="list"`: on the applications pages. Open applications the owner received
 *   load their details (answers, timeline) on their own.
 * - `variant="page"`: the application's own page: everything, including the full timeline.
 *
 * After an action (or a 409 with a fresh copy), `onChanged` receives the new application;
 * `null` means "reload everything" (e.g. it no longer exists).
 */
export function ApplicationCard({
  application,
  variant = "list",
  onChanged,
}: {
  application: ApplicationSummary;
  variant?: "list" | "page";
  onChanged: (fresh: ApplicationDetail | null) => void;
}) {
  const active = isActive(application);
  const owner = application.viewerRole === "owner";
  const chip = statusChip(application);
  const tone = statusTone[chip.tone];
  const banner = arrangementBanner(application);

  // Open applications the owner received show the answers, which only the detail has.
  const wantsDetail = variant === "page" || (owner && active);
  const detail = useApiResource(
    wantsDetail && !isDetailed(application) ? `application:${application.id}:${application.updatedAt}` : null,
    (signal) => applicationsApi.get(application.id, signal),
  );
  const full: ApplicationDetail | null = isDetailed(application) ? application : detail.data;

  const counterpart = application.counterpart;
  const phone = owner ? (counterpart as ApplicantCounterpart).contactPhone : null;
  const lastEvent = full?.timeline.at(-1);

  return (
    <Card
      component="article"
      aria-labelledby={`application-${application.id}-title`}
      sx={{ p: 3, display: "flex", flexDirection: "column", gap: active ? 3 : 2, bgcolor: active ? color.white : color.cream }}
    >
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 2,
          ...(owner && application.status === "pending" && full && variant === "list"
            ? { pb: 2, borderBottom: `1px solid ${color.borderSubtle}` }
            : {}),
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 2, minWidth: 0 }}>
          <Box
            component={Link}
            href={`/cats/${encodeURIComponent(application.cat.id)}`}
            aria-label={`View ${catName(application.cat.name)}'s listing`}
            sx={{
              position: "relative",
              width: active ? 64 : 56,
              height: active ? 64 : 56,
              flexShrink: 0,
              borderRadius: "12px",
              overflow: "hidden",
              border: `1px solid ${color.borderSubtle}`,
            }}
          >
            <CatPhoto url={application.cat.photo?.url} alt={catName(application.cat.name)} sizes="64px" />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <Typography
                id={`application-${application.id}-title`}
                variant={active ? "h5" : "h6"}
                component={variant === "page" ? "h1" : "h2"}
              >
                {variant === "list" ? (
                  <MuiLink
                    component={Link}
                    href={applicationHref(application.id)}
                    underline="hover"
                    sx={{ color: "inherit" }}
                  >
                    {cardTitle(application)}
                  </MuiLink>
                ) : (
                  cardTitle(application)
                )}
              </Typography>
              <Box
                component="span"
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.75,
                  px: 1.25,
                  py: 0.25,
                  borderRadius: "999px",
                  bgcolor: tone.container,
                  color: tone.main,
                  fontSize: 12,
                  lineHeight: "16px",
                  fontWeight: 500,
                }}
              >
                <Box component="span" aria-hidden sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: tone.main }} />
                {chip.label}
              </Box>
            </Box>
            <Typography color="text.secondary">
              {cardMeta(application)}
              {phone && application.status === "accepted" && (
                <>
                  {" · Phone: "}
                  <Box component="a" href={`tel:${phone}`} sx={{ fontFamily: mono, fontSize: 13, color: "inherit" }}>
                    {formatIndianPhone(phone)}
                  </Box>
                </>
              )}
            </Typography>
            {phone && application.status === "pending" && (
              <Typography
                sx={{ mt: 0.25, display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: 0.5, fontSize: 13, fontWeight: 600 }}
              >
                <CallIcon aria-hidden sx={{ fontSize: 16, color: color.terracottaHover }} />
                <Box
                  component="a"
                  href={`tel:${phone}`}
                  sx={{ fontFamily: mono, color: color.terracottaHover, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
                >
                  {formatIndianPhone(phone)}
                </Box>
                <Box component="span" sx={{ color: color.textMuted, fontWeight: 400 }}>
                  (Shared with consent while pending/accepted)
                </Box>
              </Typography>
            )}
          </Box>
        </Box>

        <CardActions application={application} onChanged={onChanged} />
      </Box>

      <AdoptionTracker steps={trackerSteps(application)} inset={!active} />

      {/* Answers: the owner reviewing, or anyone on the application's own page. */}
      {wantsDetail && (owner ? application.status === "pending" || variant === "page" : variant === "page") &&
        (full ? (
          <Answers application={full} />
        ) : detail.error ? (
          <Typography variant="body2" color="text.secondary">
            The answers couldn&apos;t be loaded.{" "}
            <MuiLink component="button" onClick={detail.reload}>
              Try again
            </MuiLink>
          </Typography>
        ) : (
          <Box aria-busy="true" sx={{ display: "grid", gap: 1 }}>
            <Skeleton width="30%" />
            <Skeleton width="90%" />
            <Skeleton width="70%" />
          </Box>
        ))}

      {/* The latest step, for arrangements in progress (the full timeline is on the page). */}
      {variant === "list" && application.status === "accepted" && lastEvent && (
        <Box sx={{ borderTop: `1px solid ${color.borderSubtle}`, pt: 2 }}>
          <TimelineEntry text={timelineText(lastEvent, application)} at={lastEvent.at} />
        </Box>
      )}

      {variant === "page" && full && (
        <Box component="section" aria-label="Timeline" sx={{ borderTop: `1px solid ${color.borderSubtle}`, pt: 2, display: "flex", flexDirection: "column", gap: 1 }}>
          {[...full.timeline].reverse().map((event) => (
            <TimelineEntry key={`${event.type}-${event.at}`} text={timelineText(event, application)} at={event.at} />
          ))}
        </Box>
      )}

      {banner && (
        <Alert severity={banner.severity} role="status">
          <AlertTitle>{banner.title}</AlertTitle>
          {banner.text}
        </Alert>
      )}

      {variant === "page" && !owner && full?.contactPhone && active && (
        <Typography variant="caption" color="text.secondary">
          You shared {formatIndianPhone(full.contactPhone)} with the caregiver. It is hidden again once the application ends.
        </Typography>
      )}
    </Card>
  );
}

function TimelineEntry({ text, at }: { text: string; at: string }) {
  return (
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.25 }}>
      <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: color.sage, mt: 0.875, flexShrink: 0 }} />
      <Box>
        <Typography sx={{ fontSize: 13, lineHeight: "18px", fontWeight: 600 }}>{text}</Typography>
        <Typography variant="body2" color="text.secondary">
          {formatEventTime(at)}
        </Typography>
      </Box>
    </Box>
  );
}

function Answers({ application }: { application: ApplicationDetail }) {
  const { answers } = application;
  const items: [string, string | null][] = [
    ["Motivation", answers.motivation],
    ["Home environment", answers.homeEnvironment],
    ["Experience", answers.experience],
    ["Long-term plan", answers.longTermPlan],
    ["Existing pets", answers.existingPets],
    ["Additional message", answers.message],
  ];
  return (
    <Box component="dl" sx={{ m: 0, display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
      {items
        .filter((item): item is [string, string] => Boolean(item[1]))
        .map(([label, text]) => (
          <Box key={label}>
            <Typography component="dt" sx={{ fontSize: 13, lineHeight: "18px", fontWeight: 600, color: color.textMuted }}>
              {label}
            </Typography>
            <Typography component="dd" sx={{ m: 0, whiteSpace: "pre-line" }}>
              {text}
            </Typography>
          </Box>
        ))}
    </Box>
  );
}

/** Buttons for exactly the actions the backend allows, each behind a confirmation dialog. */
function CardActions({
  application,
  onChanged,
}: {
  application: ApplicationSummary;
  onChanged: (fresh: ApplicationDetail | null) => void;
}) {
  const notify = useNotify();
  const [open, setOpen] = useState<ActionSpec | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const specs = actionsFor(application);
  const completedForOwner = application.viewerRole === "owner" && application.status === "completed";

  if (specs.length === 0 && !completedForOwner) return null;

  async function run(spec: ActionSpec) {
    setIsPending(true);
    setError(null);
    try {
      const fresh = await applicationsApi.act(application.id, spec.action);
      setOpen(null);
      notify(spec.success);
      onChanged(fresh);
    } catch (caught) {
      const appError = toAppError(caught);
      if (appError.kind === "state_changed") {
        // Someone else acted first. Show the application as it is now; never retry.
        setOpen(null);
        notify(`${appError.message}. The application has been refreshed.`, "error");
        onChanged((appError.details as ApplicationDetail | undefined) ?? null);
      } else if (appError.kind === "not_found") {
        setOpen(null);
        notify("This application no longer exists.", "error");
        onChanged(null);
      } else {
        setError(appError.message);
      }
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
      {specs.map((spec) =>
        spec.variant === "danger" ? (
          <Button
            key={spec.action}
            variant="outlined"
            color="error"
            onClick={() => {
              setError(null);
              setOpen(spec);
            }}
            sx={{ ...pill, bgcolor: color.white, "&:hover": { bgcolor: color.errorContainer } }}
          >
            {spec.label}
          </Button>
        ) : (
          <Button
            key={spec.action}
            variant="contained"
            onClick={() => {
              setError(null);
              setOpen(spec);
            }}
            sx={pill}
          >
            {spec.label}
          </Button>
        ),
      )}
      {completedForOwner && (
        <Button
          component={Link}
          href={listingLinks.story(application.cat.id)}
          variant="outlined"
          color="inherit"
          sx={{ ...pill, bgcolor: color.white, borderColor: color.borderStrong }}
        >
          Manage Happy Tails
        </Button>
      )}

      <ConfirmDialog
        open={open !== null}
        title={open?.dialog.title ?? ""}
        confirmLabel={open?.dialog.confirm ?? ""}
        cancelLabel={open?.dialog.cancel}
        destructive={open?.dialog.destructive}
        isPending={isPending}
        error={error}
        onConfirm={() => open && run(open)}
        onClose={() => setOpen(null)}
      >
        {open?.dialog.body}
      </ConfirmDialog>
    </Box>
  );
}
