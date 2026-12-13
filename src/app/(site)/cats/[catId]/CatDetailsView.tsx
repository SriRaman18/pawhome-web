"use client";

import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import MedicalServicesOutlinedIcon from "@mui/icons-material/MedicalServicesOutlined";
import ScheduleIcon from "@mui/icons-material/Schedule";
import VaccinesOutlinedIcon from "@mui/icons-material/VaccinesOutlined";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Skeleton from "@mui/material/Skeleton";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CatCard, CatGrid } from "@/components/cats/CatCard";
import { CatGallery } from "@/components/cats/CatGallery";
import { SaveCatButton } from "@/components/cats/SaveCatButton";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { StatusChip } from "@/components/common/StatusChip";
import { UserAvatar } from "@/components/layout/UserAvatar";
import { catsApi } from "@/lib/api/cats";
import type { CatDetail } from "@/lib/api/types";
import { useAuth } from "@/lib/auth/AuthProvider";
import { useLastExploreHref } from "@/lib/cats/exploreFilters";
import {
  NEUTERED_LABEL,
  PERSONALITY_LABEL,
  VACCINATION_LABEL,
  catDetailLine,
  catName,
  formatLongDate,
  formatMemberSince,
  placeLabel,
} from "@/lib/format";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { listingLinks } from "@/lib/listings";
import { loginHref } from "@/lib/navigation";
import { CAT_STATUS_DISPLAY } from "@/lib/status";
import { color, radius } from "@/theme/tokens";

/** label-lg / label-md / label-sm from the design system, for plain text spans. */
const labelLg = { fontSize: 15, lineHeight: "20px", fontWeight: 600 } as const;
const labelMd = { fontSize: 13, lineHeight: "18px", fontWeight: 600, letterSpacing: "0.1px" } as const;
const labelSm = { fontSize: 12, lineHeight: "16px", fontWeight: 500, letterSpacing: "0.2px" } as const;

/**
 * /cats/:catId. Data: GET /cats/:id (personalised when logged in: isOwner, isSaved,
 * activeApplicationId), then GET /cats/:id/similar.
 *
 * The request runs in the browser so the session cookie is sent and the page knows
 * who is looking. A public visitor gets 404 for adopted or removed cats.
 */
export function CatDetailsView({ catId }: { catId: string }) {
  const { status: authStatus } = useAuth();
  const backHref = useLastExploreHref();

  // Load once the login state is known, so isOwner/isSaved/activeApplicationId match the viewer.
  const viewerKey = authStatus === "loading" ? null : authStatus;
  const cat = useApiResource(viewerKey && `cat:${catId}:${viewerKey}`, (signal) => catsApi.get(catId, signal));

  const name = cat.data ? catName(cat.data.name) : null;
  useEffect(() => {
    if (name) document.title = `${name} · PawHome`;
  }, [name]);

  return (
    <Container maxWidth="lg" sx={{ py: 4, display: "flex", flexDirection: "column", gap: 3 }}>
      <Box>
        <MuiLink
          component={Link}
          href={backHref}
          underline="none"
          sx={{
            ...labelLg,
            display: "inline-flex",
            alignItems: "center",
            gap: 0.75,
            color: color.textMuted,
            "&:hover": { color: color.terracottaHover },
          }}
        >
          <ArrowBackIcon aria-hidden sx={{ fontSize: 18 }} />
          Return to exploration
        </MuiLink>
      </Box>

      {cat.error?.kind === "not_found" || cat.error?.kind === "validation" ? (
        <EmptyState
          title="This cat is no longer listed"
          description="They may have found a home, or their listing was removed. There are other cats waiting to meet you."
          action={
            <Button href="/cats" variant="contained">
              Explore cats
            </Button>
          }
        />
      ) : cat.error && !cat.data ? (
        <ErrorState error={cat.error} onRetry={cat.reload} />
      ) : !cat.data ? (
        <DetailsSkeleton />
      ) : (
        // Keyed by viewer, so local state (e.g. saved) restarts from fresh data after login/logout.
        <CatDetails key={viewerKey} cat={cat.data} />
      )}
    </Container>
  );
}

/** A white section card (About, Health): 24px padding, 16px gaps. */
function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card component="section" sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography variant="h4" component="h2">
        {title}
      </Typography>
      {children}
    </Card>
  );
}

function CatDetails({ cat }: { cat: CatDetail }) {
  const name = catName(cat.name);
  const status = CAT_STATUS_DISPLAY[cat.status];

  return (
    <>
      {cat.urgencyActive && cat.urgency && (
        <Box
          role="note"
          sx={{
            borderRadius: `${radius.lg}px`,
            bgcolor: color.urgentContainer,
            border: `1px solid ${color.borderSubtle}`,
            px: 3,
            py: 2,
            display: "flex",
            alignItems: "center",
            gap: 1,
            color: color.urgent,
          }}
        >
          <ScheduleIcon aria-hidden sx={{ fontSize: 22, flexShrink: 0 }} />
          <Box>
            <Typography component="p" sx={labelLg}>
              Urgent rehoming needed by {formatLongDate(cat.urgency.expiresAt)}
            </Typography>
            <Typography component="p">{cat.urgency.reason}</Typography>
          </Box>
        </Box>
      )}

      <Box
        sx={{
          display: "grid",
          gap: 4,
          gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 7fr) minmax(0, 5fr)" },
          alignItems: "start",
        }}
      >
        {/* Left column: gallery, story, health */}
        <Box sx={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
          <CatGallery photos={cat.photos} name={name} />

          <SectionCard title={`About ${name}`}>
            <Typography variant="bodyLarge" color="text.secondary" sx={{ whiteSpace: "pre-line", textWrap: "pretty" }}>
              {cat.description}
            </Typography>
            {cat.personality.length > 0 && (
              <Box
                component="ul"
                aria-label="Personality"
                sx={{ listStyle: "none", p: 0, m: 0, pt: 0.5, display: "flex", gap: 1, flexWrap: "wrap" }}
              >
                {cat.personality.map((trait) => (
                  <Box
                    component="li"
                    key={trait}
                    sx={{ ...labelMd, px: 1.5, py: 0.5, borderRadius: `${radius.full}px`, bgcolor: color.surfaceContainer, color: color.charcoal }}
                  >
                    {PERSONALITY_LABEL[trait]}
                  </Box>
                ))}
              </Box>
            )}
          </SectionCard>

          <SectionCard title="Health & care details">
            <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" } }}>
              <HealthTile icon={<VaccinesOutlinedIcon />} label="Vaccination" value={VACCINATION_LABEL[cat.health.vaccination]} />
              <HealthTile
                icon={<MedicalServicesOutlinedIcon />}
                label="Neutered / Spayed"
                value={NEUTERED_LABEL[cat.health.neutered]}
              />
            </Box>
            {(cat.health.medicalNotes || cat.specialCare || cat.rehomingReason) && (
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1, pt: 0.5 }}>
                {cat.health.medicalNotes && <Note title="Medical notes" text={cat.health.medicalNotes} />}
                {cat.specialCare && <Note title="Special care requirements" text={cat.specialCare} />}
                {cat.rehomingReason && <Note title="Rehoming reason" text={cat.rehomingReason} />}
              </Box>
            )}
          </SectionCard>
        </Box>

        {/* Right column: summary + actions, caregiver */}
        <Box component="aside" sx={{ display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }}>
          <Card sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2 }}>
            <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 1 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h2" component="h1" sx={{ wordBreak: "break-word" }}>
                  {name}
                </Typography>
                <Typography color="text.secondary">{catDetailLine(cat)}</Typography>
              </Box>
              <Box sx={{ flexShrink: 0, pt: 1 }}>
                <StatusChip label={status.label} tone={status.tone} />
              </Box>
            </Box>

            <Box
              component="dl"
              sx={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 1,
                py: 2,
                m: 0,
                borderTop: `1px solid ${color.borderSubtle}`,
                borderBottom: `1px solid ${color.borderSubtle}`,
                "& dd": { m: 0 },
              }}
            >
              <Box>
                <Box component="dt" sx={{ ...labelSm, color: color.textMuted }}>
                  Location
                </Box>
                <Box component="dd" sx={labelLg}>
                  {placeLabel(cat.location)}
                </Box>
              </Box>
              <Box>
                <Box component="dt" sx={{ ...labelSm, color: color.textMuted }}>
                  Listed on
                </Box>
                <Box component="dd" sx={{ ...labelLg, fontVariantNumeric: "tabular-nums" }}>
                  {formatLongDate(cat.listedAt)}
                </Box>
              </Box>
            </Box>

            <CatActions cat={cat} name={name} />

            <Box component="p" sx={{ ...labelSm, m: 0, color: color.textMuted, textAlign: "center" }}>
              Adoption-only listing · No fees or payments on PawHome
            </Box>
          </Card>

          <CaregiverCard cat={cat} />
        </Box>
      </Box>

      <SimilarCats catId={cat.id} />
    </>
  );
}

/** The grey notice box above the actions (reserved, adopted, owner). */
function StatusNotice({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ p: 2, borderRadius: `${radius.md}px`, bgcolor: color.surfaceContainer }}>
      <Typography color="text.secondary">{children}</Typography>
    </Box>
  );
}

/**
 * What the viewer can do. Decided from the API's own fields
 * (isOwner, status, activeApplicationId), never guessed.
 */
function CatActions({ cat, name }: { cat: CatDetail; name: string }) {
  const { status: authStatus } = useAuth();
  const [isSaved, setIsSaved] = useState(cat.isSaved);
  const applyHref = `/cats/${cat.id}/apply`;
  const bigButton = { minHeight: 46 } as const;

  if (cat.isOwner) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <StatusNotice>
          {cat.needsDecision
            ? "The accepted adoption was cancelled. Decide whether to reopen this listing or remove it."
            : "This is your listing."}
        </StatusNotice>
        <Button href={listingLinks.inList(cat.id)} variant="contained" fullWidth sx={bigButton}>
          Manage listing
        </Button>
      </Box>
    );
  }

  if (cat.status === "adopted") {
    return <StatusNotice>This adoption is complete. Adopted listings are permanently read-only.</StatusNotice>;
  }

  const saveButton = <SaveCatButton catId={cat.id} name={name} isSaved={isSaved} onChange={setIsSaved} />;

  const viewApplication = cat.activeApplicationId && (
    <Button href={`/applications/${cat.activeApplicationId}`} variant="contained" fullWidth sx={bigButton}>
      View your application
    </Button>
  );

  if (cat.status === "reserved") {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
        {viewApplication || (
          <StatusNotice>{name} is currently reserved while an accepted adoption arrangement is in progress.</StatusNotice>
        )}
        {saveButton}
      </Box>
    );
  }

  // Available
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {viewApplication || (
        <Button
          // Guests log in (or register) first and come back to the application form.
          href={authStatus === "authenticated" ? applyHref : loginHref(applyHref)}
          variant="contained"
          fullWidth
          sx={bigButton}
        >
          Apply to adopt {name}
        </Button>
      )}
      {saveButton}
    </Box>
  );
}

/** "Listed by caregiver": public profile only (display name, never the full name or phone). */
function CaregiverCard({ cat }: { cat: CatDetail }) {
  const { owner } = cat;
  const details = [
    `Member since ${formatMemberSince(owner.memberSince)}`,
    owner.completedRehomings > 0 &&
      `${owner.completedRehomings} ${owner.completedRehomings === 1 ? "cat" : "cats"} rehomed`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card component="section" aria-labelledby="caregiver-heading" sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2 }}>
      <Box id="caregiver-heading" component="h2" sx={{ ...labelMd, m: 0, color: color.textMuted }}>
        Listed by caregiver
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
        <Box sx={{ borderRadius: "50%", border: `1px solid ${color.borderSubtle}`, flexShrink: 0 }}>
          <UserAvatar name={owner.displayName} photoUrl={owner.photo?.url} size={48} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="p" variant="h6" sx={{ fontFamily: "var(--font-manrope)" }}>
            {owner.displayName}
          </Typography>
          <Typography color="text.secondary">{placeLabel(owner.location)}</Typography>
          <Box component="p" sx={{ ...labelSm, m: 0, color: color.textMuted }}>
            {details}
          </Box>
        </Box>
      </Box>
      {owner.bio && (
        <Typography color="text.secondary" sx={{ whiteSpace: "pre-line" }}>
          “{owner.bio}”
        </Typography>
      )}
    </Card>
  );
}

function HealthTile({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <Box sx={{ p: 2, borderRadius: `${radius.md}px`, bgcolor: color.cream, display: "flex", alignItems: "flex-start", gap: 1 }}>
      <Box aria-hidden sx={{ color: color.sageDeep, display: "flex", "& svg": { fontSize: 20 } }}>
        {icon}
      </Box>
      <Box>
        <Box component="p" sx={{ ...labelMd, m: 0, color: color.textMuted }}>
          {label}
        </Box>
        <Typography component="p" variant="h6">
          {value}
        </Typography>
      </Box>
    </Box>
  );
}

function Note({ title, text }: { title: string; text: string }) {
  return (
    <Box>
      <Box component="h3" sx={{ ...labelLg, m: 0, color: color.charcoal }}>
        {title}
      </Box>
      <Typography color="text.secondary" sx={{ whiteSpace: "pre-line" }}>
        {text}
      </Typography>
    </Box>
  );
}

/** "Similar cats nearby": hidden when there are none or the request fails (it's extra, not essential). */
function SimilarCats({ catId }: { catId: string }) {
  const similar = useApiResource(`similar:${catId}`, (signal) => catsApi.similar(catId, signal));
  if (!similar.data || similar.data.length === 0) return null;

  return (
    <Box component="section" aria-labelledby="similar-heading" sx={{ pt: 3, display: "flex", flexDirection: "column", gap: 3 }}>
      <Typography id="similar-heading" variant="h3" component="h2">
        Similar cats nearby
      </Typography>
      <CatGrid layout="similar">
        {similar.data.map((similarCat) => (
          <li key={similarCat.id}>
            <CatCard cat={similarCat} sizes="(max-width: 600px) 100vw, (max-width: 1200px) 50vw, 300px" />
          </li>
        ))}
      </CatGrid>
    </Box>
  );
}

function DetailsSkeleton() {
  return (
    <Box
      role="status"
      aria-label="Loading cat details"
      sx={{ display: "grid", gap: 4, gridTemplateColumns: { xs: "1fr", lg: "7fr 5fr" } }}
    >
      <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        <Box sx={{ aspectRatio: "4 / 3", borderRadius: `${radius.lg}px`, bgcolor: color.cream }} />
        <Card sx={{ p: 3 }}>
          <Skeleton width="35%" height={32} />
          <Skeleton />
          <Skeleton width="80%" />
        </Card>
      </Box>
      <Card sx={{ p: 3, alignSelf: "start" }}>
        <Skeleton width="50%" height={56} />
        <Skeleton width="80%" />
        <Skeleton height={72} sx={{ my: 1 }} />
        <Skeleton variant="rounded" height={46} sx={{ borderRadius: `${radius.full}px` }} />
      </Card>
    </Box>
  );
}
