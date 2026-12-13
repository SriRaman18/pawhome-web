"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Checkbox from "@mui/material/Checkbox";
import Container from "@mui/material/Container";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { CatPhoto } from "@/components/cats/CatPhoto";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { StatusChip } from "@/components/common/StatusChip";
import { catsApi } from "@/lib/api/cats";
import { toAppError } from "@/lib/api/errors";
import { happyTailApi, type HappyTailResult } from "@/lib/api/listings";
import type { CatDetail, HappyTailOwnerView } from "@/lib/api/types";
import { catName, formatMemberSince, placeLabel } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { listingLinks } from "@/lib/listings";
import { useNotify } from "@/lib/notify/NotifyProvider";
import { STORY_LIMITS, storySchema, type StoryValues } from "@/lib/validation/happyTail";
import { color } from "@/theme/tokens";

const frame = { maxWidth: 896, py: 4, display: "flex", flexDirection: "column", gap: 3 } as const;

const toOwnerView = ({ story, isPublished, publishedAt, updatedAt }: HappyTailResult): HappyTailOwnerView => ({
  story,
  isPublished,
  publishedAt,
  updatedAt,
});

function BackButton() {
  return (
    <Button component={Link} href={listingLinks.list} variant="outlined">
      Back to my listings
    </Button>
  );
}

/**
 * "Manage Happy Tails story" for one adopted cat. The cat (with its story) comes from
 * GET /cats/:id, which includes the owner fields `happyTail` and `canShareHappyTail`.
 *
 * Three states, all on one form:
 *   - no story yet          → write it, agree to publish, "Publish story";
 *   - unpublished story     → the kept text, agree again, "Publish story";
 *   - published story       → edit it ("Save story changes") or "Unpublish story".
 */
export function StoryView({ catId }: { catId: string }) {
  const cat = useApiResource(`story:${catId}`, (signal) => catsApi.get(catId, signal));

  if (cat.error && !cat.data) {
    const missing = cat.error.kind === "not_found" || cat.error.kind === "validation";
    return (
      <Container maxWidth={false} sx={frame}>
        <Card>
          <ErrorState
            error={cat.error}
            title={missing ? "Listing not found" : undefined}
            description={missing ? "This listing doesn't exist or was removed." : undefined}
            onRetry={cat.reload}
            action={<BackButton />}
          />
        </Card>
      </Container>
    );
  }
  if (!cat.data) return <LoadingState label="Loading story…" />;

  const listing = cat.data;
  const name = catName(listing.name);

  return (
    <Container maxWidth={false} sx={frame}>
      <Box>
        <Typography variant="h2" component="h1">
          Manage Happy Tails story
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          Share a brief, heartwarming update about {name}&apos;s adoption. Only you (the original caregiver) can
          publish, edit, or unpublish this story.
        </Typography>
      </Box>

      {!listing.isOwner ? (
        <Card>
          <ErrorState
            error={null}
            title="You can't manage this story"
            description="Only the person who listed a cat can share its Happy Tails story."
            action={<BackButton />}
          />
        </Card>
      ) : (
        <>
          <CatSummary cat={listing} name={name} />
          {listing.canShareHappyTail ? (
            <StoryForm
              // A new story from the server (after an action) starts the form afresh.
              key={`${listing.happyTail?.updatedAt ?? "none"}:${listing.happyTail?.isPublished ?? false}`}
              catId={listing.id}
              name={name}
              happyTail={listing.happyTail ?? null}
              onSaved={(happyTail) => cat.setData({ ...listing, happyTail })}
              onStateChanged={cat.reload}
            />
          ) : (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Alert severity="info" role="status">
                <AlertTitle>Not adopted yet</AlertTitle>A Happy Tails story can be shared once {name}&apos;s adoption
                is completed: after you confirm the handover and the adopter confirms receipt.
              </Alert>
              <Box>
                <BackButton />
              </Box>
            </Box>
          )}
        </>
      )}
    </Container>
  );
}

/** The design's read-only summary of the adopted cat. */
function CatSummary({ cat, name }: { cat: CatDetail; name: string }) {
  const adopted = cat.status === "adopted";
  const meta = [placeLabel(cat.location), cat.adoptedAt ? `Adopted ${formatMemberSince(cat.adoptedAt)}` : null]
    .filter(Boolean)
    .join(" · ");
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 2,
        p: 2,
        borderRadius: "20px",
        bgcolor: color.cream,
        border: `1px solid ${color.borderSubtle}`,
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: 64,
          height: 64,
          flexShrink: 0,
          borderRadius: "12px",
          overflow: "hidden",
          border: `1px solid ${color.borderSubtle}`,
        }}
      >
        <CatPhoto url={cat.photos[0]?.url} alt={name} sizes="64px" />
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <Typography variant="h6" component="h2">
            {name}
          </Typography>
          <StatusChip
            size="small"
            tone={adopted ? "adopted" : "warning"}
            label={adopted ? "Adopted · Read-only listing" : cat.status === "reserved" ? "Reserved" : "Available"}
          />
        </Box>
        <Typography color="text.secondary">{meta}</Typography>
      </Box>
    </Box>
  );
}

function StoryForm({
  catId,
  name,
  happyTail,
  onSaved,
  onStateChanged,
}: {
  catId: string;
  name: string;
  happyTail: HappyTailOwnerView | null;
  onSaved: (happyTail: HappyTailOwnerView) => void;
  onStateChanged: () => void;
}) {
  const notify = useNotify();
  const published = happyTail?.isPublished ?? false;
  // Consent is asked whenever this save would make the story public.
  const needsConsent = !published;
  const schema = useMemo(() => storySchema(needsConsent), [needsConsent]);

  const {
    control,
    handleSubmit,
    setError,
    formState: { isSubmitting },
  } = useForm<StoryValues>({
    resolver: zodResolver(schema),
    defaultValues: { story: happyTail?.story ?? "", consent: false },
  });
  const story = useWatch({ control, name: "story" });
  const length = story.trim().length;

  const [unpublishOpen, setUnpublishOpen] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [unpublishError, setUnpublishError] = useState<string | null>(null);

  /** 409 (no longer adopted) or 404 (story gone): explain, refresh, don't retry. */
  function handleConflict(caught: unknown): boolean {
    const error = toAppError(caught);
    if (error.kind !== "state_changed" && error.kind !== "not_found") return false;
    notify(`${error.message}. The page has been refreshed.`, "error");
    onStateChanged();
    return true;
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const result = await happyTailApi.publish(catId, values.story.trim());
      notify(published ? "Story changes saved" : `${name}'s story is now published on Happy Tails`);
      onSaved(toOwnerView(result));
    } catch (caught) {
      if (handleConflict(caught)) return;
      const error = toAppError(caught);
      // A rule the form missed (e.g. after trimming): show it under the story.
      setError("story", { message: error.fieldErrors?.story ?? error.message });
    }
  });

  async function unpublish() {
    setUnpublishing(true);
    setUnpublishError(null);
    try {
      const result = await happyTailApi.unpublish(catId);
      setUnpublishOpen(false);
      notify(`${name}'s story was unpublished. The text is kept if you want to publish it again.`);
      onSaved(toOwnerView(result));
    } catch (caught) {
      if (handleConflict(caught)) {
        setUnpublishOpen(false);
      } else {
        setUnpublishError(toAppError(caught).message);
      }
    } finally {
      setUnpublishing(false);
    }
  }

  const chip = published
    ? { label: "Published", tone: "success" as const }
    : happyTail
      ? { label: "Unpublished", tone: "neutral" as const }
      : { label: "Not published", tone: "neutral" as const };

  return (
    <Card
      component="form"
      noValidate
      onSubmit={onSubmit}
      aria-labelledby="story-label"
      sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2 }}
    >
      <Controller
        control={control}
        name="story"
        render={({ field, fieldState }) => (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
              <Typography
                component="label"
                id="story-label"
                htmlFor="story-input"
                sx={{ fontSize: 15, lineHeight: "20px", fontWeight: 600, color: color.charcoal }}
              >
                Happy Tails story ({STORY_LIMITS.min}–{STORY_LIMITS.max} characters)
              </Typography>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                {published && (
                  <Typography
                    component={Link}
                    href="/happy-tails"
                    variant="labelMedium"
                    sx={{ color: color.terracottaHover, textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
                  >
                    View on Happy Tails
                  </Typography>
                )}
                <StatusChip size="small" tone={chip.tone} label={chip.label} />
              </Box>
            </Box>
            <TextField
              {...field}
              inputRef={field.ref}
              id="story-input"
              multiline
              minRows={5}
              error={Boolean(fieldState.error)}
              placeholder={`How is ${name} settling into the new home?`}
              slotProps={{
                htmlInput: { maxLength: STORY_LIMITS.max, "aria-describedby": "story-note story-count story-error" },
              }}
            />
            {fieldState.error && (
              <Typography id="story-error" role="alert" variant="caption" sx={{ color: color.error }}>
                {fieldState.error.message}
              </Typography>
            )}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: 2,
                color: color.textMuted,
              }}
            >
              <Typography id="story-note" variant="caption" color="inherit">
                Publicly shows {name}&apos;s photos, name, city, and adoption month—never personal names or phone
                numbers.
              </Typography>
              <Typography
                id="story-count"
                variant="caption"
                color="inherit"
                aria-live="polite"
                sx={{ fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}
              >
                {length} / {STORY_LIMITS.max}
              </Typography>
            </Box>
          </Box>
        )}
      />

      {needsConsent && (
        <Controller
          control={control}
          name="consent"
          render={({ field, fieldState }) => (
            <Box
              sx={{
                p: 2,
                borderRadius: "12px",
                bgcolor: color.cream,
                border: `1px solid ${fieldState.error ? color.error : color.borderSubtle}`,
                display: "flex",
                flexDirection: "column",
                gap: 0.5,
              }}
            >
              <Box component="label" sx={{ display: "flex", alignItems: "flex-start", gap: 1, cursor: "pointer" }}>
                <Checkbox
                  checked={field.value}
                  onChange={(event) => field.onChange(event.target.checked)}
                  onBlur={field.onBlur}
                  slotProps={{ input: { ref: field.ref } }}
                  sx={{ p: 0, mt: 0.25 }}
                />
                <Typography component="span">
                  I agree to publish this story publicly on Happy Tails. I can edit or unpublish it at any time.
                </Typography>
              </Box>
              {fieldState.error && (
                <Typography role="alert" variant="caption" sx={{ pl: 4, color: color.error }}>
                  {fieldState.error.message}
                </Typography>
              )}
            </Box>
          )}
        />
      )}

      <Box
        sx={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          pt: 2,
          borderTop: `1px solid ${color.borderSubtle}`,
        }}
      >
        {published ? (
          <Button
            type="button"
            onClick={() => {
              setUnpublishError(null);
              setUnpublishOpen(true);
            }}
            disabled={isSubmitting}
            sx={{
              bgcolor: color.errorContainer,
              color: color.error,
              "&:hover": { bgcolor: "#F7D2C6" },
            }}
          >
            Unpublish story
          </Button>
        ) : (
          <Box />
        )}
        <Button type="submit" variant="contained" loading={isSubmitting}>
          {published ? "Save story changes" : "Publish story"}
        </Button>
      </Box>

      <ConfirmDialog
        open={unpublishOpen}
        title="Unpublish this story?"
        confirmLabel="Unpublish story"
        destructive
        isPending={unpublishing}
        error={unpublishError}
        onConfirm={unpublish}
        onClose={() => setUnpublishOpen(false)}
      >
        {name}&apos;s story will be removed from Happy Tails straight away. The text is kept here, so you can publish
        it again later.
      </ConfirmDialog>
    </Card>
  );
}
