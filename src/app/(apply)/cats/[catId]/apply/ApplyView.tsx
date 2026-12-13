"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Checkbox from "@mui/material/Checkbox";
import Container from "@mui/material/Container";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Controller, useForm, useWatch, type FieldPath } from "react-hook-form";
import { applicationHref } from "@/components/applications/ApplicationCard";
import { CatPhoto } from "@/components/cats/CatPhoto";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { FormTextField } from "@/components/forms/FormTextField";
import { FocusedHeader } from "@/components/layout/FocusedHeader";
import { applicationsApi } from "@/lib/api/applications";
import { catsApi } from "@/lib/api/cats";
import { toAppError, type AppError } from "@/lib/api/errors";
import type { CatDetail } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { catName, exactAge, GENDER_LABEL, placeLabel } from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { useNotify } from "@/lib/notify/NotifyProvider";
import { formatIndianPhone } from "@/lib/validation/account";
import {
  APPLY_LIMITS,
  EMPTY_APPLICATION,
  applyFieldFromServer,
  applySchema,
  toApplyInput,
  type ApplyValues,
} from "@/lib/validation/application";
import { color } from "@/theme/tokens";

const MY_APPLICATIONS = "/dashboard/applications?view=applicant";

/**
 * /cats/:catId/apply, as in the "Apply to adopt" design: the questions on the left,
 * a summary of the cat on the right, in the focused layout (no site navigation).
 * The cat is loaded first so the page can explain why applying isn't possible
 * (your own cat, already applied, reserved or adopted) instead of showing the form.
 */
export function ApplyView({ catId }: { catId: string }) {
  const cat = useApiResource(`apply:${catId}`, (signal) => catsApi.get(catId, signal));
  // Set when the backend says the cat stopped accepting applications while filling in.
  const [closedMessage, setClosedMessage] = useState<string | null>(null);
  const catHref = `/cats/${encodeURIComponent(catId)}`;
  const name = cat.data ? catName(cat.data.name) : null;

  let body: ReactNode;
  if (cat.error && !cat.data) {
    const missing = cat.error.kind === "not_found" || cat.error.kind === "validation";
    body = (
      <Card>
        <ErrorState
          error={cat.error}
          title={missing ? "This cat is no longer listed" : undefined}
          description={missing ? "The listing was removed or the link is wrong." : undefined}
          onRetry={cat.reload}
          action={
            <Button component={Link} href="/cats" variant="outlined">
              Explore other cats
            </Button>
          }
        />
      </Card>
    );
  } else if (!cat.data) {
    body = <LoadingState label="Loading…" />;
  } else {
    body = (
      <Box
        sx={{
          display: "grid",
          gap: 4,
          alignItems: "start",
          gridTemplateColumns: { xs: "1fr", lg: "8fr 4fr" },
        }}
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
          <Box>
            <Typography variant="h2" component="h1">
              Apply to adopt {name}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              Take a few minutes to introduce yourself and your home. Thoughtful answers help the caregiver feel
              confident.
            </Typography>
          </Box>
          <ApplyBody cat={cat.data} closedMessage={closedMessage} onClosed={setClosedMessage} />
        </Box>
        <CatSummary cat={cat.data} />
      </Box>
    );
  }

  return (
    <>
      <FocusedHeader backHref={catHref} backLabel={name ? `Back to ${name}'s profile` : "Back to cat profile"} />
      <Container maxWidth={false} component="main" id="main-content" sx={{ maxWidth: 896, py: 4 }}>
        {body}
      </Container>
    </>
  );
}

/** The form, or an explanation of why there is none. */
function ApplyBody({
  cat,
  closedMessage,
  onClosed,
}: {
  cat: CatDetail;
  closedMessage: string | null;
  onClosed: (message: string) => void;
}) {
  const name = catName(cat.name);
  const catHref = `/cats/${encodeURIComponent(cat.id)}`;

  if (cat.isOwner) {
    return (
      <Blocked title="This is your listing" text="You can't apply to adopt your own cat.">
        <Button component={Link} href="/dashboard/listings" variant="contained">
          Go to my listings
        </Button>
      </Blocked>
    );
  }
  if (cat.activeApplicationId) {
    return (
      <Blocked title={`You've already applied for ${name}`} text="Follow its progress on your application.">
        <Button component={Link} href={applicationHref(cat.activeApplicationId)} variant="contained">
          View your application
        </Button>
      </Blocked>
    );
  }
  if (closedMessage || cat.status !== "available") {
    return (
      <Blocked
        title={`${name} isn't accepting applications`}
        text={
          closedMessage ??
          (cat.status === "adopted"
            ? `${name} has already been adopted.`
            : `${name} is reserved while an accepted adoption arrangement is in progress.`)
        }
      >
        <Button component={Link} href="/cats" variant="contained">
          Explore other cats
        </Button>
        <Button component={Link} href={catHref} variant="outlined" color="inherit">
          Back to {name}&apos;s profile
        </Button>
      </Blocked>
    );
  }
  return <ApplyForm cat={cat} onClosed={onClosed} />;
}

function Blocked({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Alert severity="info" role="status">
        <AlertTitle>{title}</AlertTitle>
        {text}
      </Alert>
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>{children}</Box>
    </Box>
  );
}

function ApplyForm({ cat, onClosed }: { cat: CatDetail; onClosed: (message: string) => void }) {
  const { user } = useAuth();
  const router = useRouter();
  const notify = useNotify();
  const [formError, setFormError] = useState<AppError | null>(null);
  const name = catName(cat.name);

  const { control, handleSubmit, setError, formState } = useForm<ApplyValues>({
    resolver: zodResolver(applySchema),
    defaultValues: EMPTY_APPLICATION,
  });
  const values = useWatch({ control });
  const count = (field: keyof typeof APPLY_LIMITS) => {
    const length = (values[field] ?? "").trim().length;
    const { min, max } = APPLY_LIMITS[field];
    return `${length}/${max} characters · at least ${min}`;
  };

  const onSubmit = handleSubmit(async (formValues) => {
    setFormError(null);
    try {
      const application = await applicationsApi.apply(cat.id, toApplyInput(formValues));
      notify(`Application sent to ${cat.owner.displayName}`);
      router.replace(applicationHref(application.id));
    } catch (caught) {
      const error = toAppError(caught);
      if (error.kind === "state_changed") {
        // Reserved or removed while filling in: explain instead of the form. Not retried.
        onClosed(`${error.message}. Another application may have been accepted.`);
        return;
      }
      if (error.kind === "duplicate") {
        setFormError(error);
        return;
      }
      let placed = false;
      for (const [path, message] of Object.entries(error.fieldErrors)) {
        const field = applyFieldFromServer(path);
        if (field) {
          setError(field as FieldPath<ApplyValues>, { type: "server", message }, { shouldFocus: !placed });
          placed = true;
        }
      }
      if (!placed) setFormError(error);
    }
  });

  return (
    <Card
      component="form"
      noValidate
      onSubmit={onSubmit}
      sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2 }}
    >
      <FormTextField
        control={control}
        name="motivation"
        label="Motivation: Why do you want to adopt this cat? *"
        multiline
        minRows={3}
        hint={count("motivation")}
      />
      <FormTextField
        control={control}
        name="experience"
        label="Experience: Previous experience with cats or other pets *"
        multiline
        minRows={3}
        hint={count("experience")}
      />
      <FormTextField
        control={control}
        name="homeEnvironment"
        label="Home environment: Describe where the cat will live *"
        multiline
        minRows={3}
        hint={count("homeEnvironment")}
      />
      <FormTextField
        control={control}
        name="existingPets"
        label="Existing pets (optional)"
        placeholder="e.g. No other pets currently"
      />
      <FormTextField
        control={control}
        name="longTermPlan"
        label="Long-term plan: How do you plan to care for the cat? *"
        multiline
        minRows={3}
        hint={count("longTermPlan")}
      />
      <FormTextField
        control={control}
        name="message"
        label="Additional message (optional)"
        multiline
        minRows={2}
        placeholder="Anything else you'd like the caregiver to know"
      />

      <Controller
        control={control}
        name="phoneConsent"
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
                slotProps={{ input: { ref: field.ref, "aria-describedby": "consent-note" } }}
                sx={{ p: 0, mt: 0.25 }}
              />
              <Typography component="span">
                I consent to share my profile phone number (
                <Box component="span" sx={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 14 }}>
                  {user ? formatIndianPhone(user.phone) : "your number"}
                </Box>
                ) with {name}&apos;s caregiver while this application is pending or accepted.
              </Typography>
            </Box>
            <Typography id="consent-note" variant="caption" color="text.secondary" sx={{ pl: 4 }}>
              Your phone number is automatically hidden if the application is rejected, cancelled, or completed.
            </Typography>
            {fieldState.error && (
              <Typography role="alert" variant="caption" sx={{ pl: 4, color: color.error }}>
                {fieldState.error.message}
              </Typography>
            )}
          </Box>
        )}
      />

      {formError && (
        <Alert severity="error" role="alert">
          {formError.message}
          {formError.kind === "duplicate" && (
            <>
              {" "}
              <Link href={MY_APPLICATIONS}>See your applications</Link>
            </>
          )}
        </Alert>
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: 1, pt: 1 }}>
        <Button
          component={Link}
          href={`/cats/${encodeURIComponent(cat.id)}`}
          variant="outlined"
          color="inherit"
          sx={{ minHeight: 46, px: 3, bgcolor: color.white, borderColor: color.borderSubtle }}
        >
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={formState.isSubmitting} sx={{ minHeight: 46, px: 3 }}>
          Submit application
        </Button>
      </Box>
    </Card>
  );
}

/** Sidebar card. The caregiver appears by display name only, never full name or phone. */
function CatSummary({ cat }: { cat: CatDetail }) {
  const name = catName(cat.name);
  const details = [cat.breed, exactAge(cat.age), cat.gender === "unknown" ? null : GENDER_LABEL[cat.gender]]
    .filter(Boolean)
    .join(" · ");
  return (
    <Card component="aside" aria-label={`About ${name}`} sx={{ overflow: "hidden", p: 0 }}>
      <Box sx={{ position: "relative", aspectRatio: "4 / 3" }}>
        <CatPhoto url={cat.photos[0]?.url} alt={name} sizes="(min-width: 1200px) 280px, 100vw" />
      </Box>
      <Box sx={{ p: 2, display: "flex", flexDirection: "column", gap: 0.5 }}>
        <Typography variant="h5" component="h2">
          {name}
        </Typography>
        <Typography color="text.secondary">{details}</Typography>
        <Typography sx={{ fontSize: 13, lineHeight: "18px", fontWeight: 600, color: color.textMuted }}>
          {placeLabel(cat.location)} · Caregiver: {cat.owner.displayName}
        </Typography>
      </Box>
    </Card>
  );
}
