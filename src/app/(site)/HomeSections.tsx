"use client";

import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import type { ReactNode } from "react";
import { CatCard, CatGrid, CatGridSkeleton } from "@/components/cats/CatCard";
import { HappyTailCard } from "@/components/happyTails/HappyTailCard";
import { catsApi } from "@/lib/api/cats";
import { happyTailsApi, statsApi } from "@/lib/api/public";
import { useApiResource } from "@/lib/hooks/useApiResource";
import { color } from "@/theme/tokens";

/**
 * Home sections that need live data. Each one hides itself when there is nothing to
 * show (or its request fails), so a new, empty platform still has a clean Home.
 */

/**
 * The numbers under the hero. The API returns null for a number below 10 (small
 * numbers look empty rather than trustworthy); then the whole row is hidden.
 */
export function HeroStats() {
  const stats = useApiResource("stats", (signal) => statsApi.get(signal));
  const data = stats.data;
  if (!data || data.catsAvailable === null || data.catsAdopted === null || data.activeMembers === null) return null;

  const items = [
    { value: data.catsAvailable, label: "Cats currently listed", tint: color.charcoal },
    { value: data.catsAdopted, label: "Completed adoptions", tint: color.sageDeep },
    { value: data.activeMembers, label: "Active members", tint: color.charcoal },
  ];
  return (
    <Box
      component="dl"
      sx={{
        display: "grid",
        gridTemplateColumns: "repeat(3, 1fr)",
        gap: 2,
        pt: 2,
        m: 0,
        borderTop: "1px solid",
        borderColor: "divider",
      }}
    >
      {items.map((item) => (
        <Box key={item.label} sx={{ display: "flex", flexDirection: "column-reverse" }}>
          <Typography component="dt" variant="body2" color="text.secondary">
            {item.label}
          </Typography>
          <Typography component="dd" variant="h3" sx={{ m: 0, color: item.tint, fontVariantNumeric: "tabular-nums" }}>
            {item.value.toLocaleString("en-IN")}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

/** A Home band: full-width background, 48px top/bottom, content in the page container. */
function HomeSection({
  id,
  band = false,
  borders = "none",
  children,
}: {
  id: string;
  /** Background band: cream (Happy Tails) or white (cats). None: the ivory page. */
  band?: false | "cream" | "white";
  borders?: "none" | "y" | "top";
  children: ReactNode;
}) {
  return (
    <Box
      component="section"
      aria-labelledby={id}
      sx={{
        py: 6,
        bgcolor: band === "cream" ? color.cream : band === "white" ? color.white : undefined,
        borderTop: borders !== "none" ? `1px solid ${color.borderSubtle}` : undefined,
        borderBottom: borders === "y" ? `1px solid ${color.borderSubtle}` : undefined,
      }}
    >
      <Container maxWidth="lg" sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {children}
      </Container>
    </Box>
  );
}

function SectionHeader({
  id,
  overline,
  title,
  description,
  linkHref,
  linkLabel,
}: {
  id: string;
  overline?: string;
  title: string;
  description?: string;
  linkHref: string;
  linkLabel: string;
}) {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 2 }}>
      <Box>
        {overline && (
          <Typography variant="overline" component="p" sx={{ color: color.urgent }}>
            {overline}
          </Typography>
        )}
        <Typography id={id} variant="h3" component="h2" sx={{ mt: overline ? 0.5 : 0 }}>
          {title}
        </Typography>
        {description && (
          <Typography color="text.secondary" sx={{ mt: 0.5 }}>
            {description}
          </Typography>
        )}
      </Box>
      <MuiLink
        component={Link}
        href={linkHref}
        underline="hover"
        sx={{
          display: "inline-flex",
          alignItems: "center",
          gap: 0.5,
          color: color.terracotta,
          fontSize: 15,
          lineHeight: "20px",
          fontWeight: 600,
        }}
      >
        {linkLabel}
        <ArrowForwardIcon aria-hidden sx={{ fontSize: 16 }} />
      </MuiLink>
    </Box>
  );
}

/**
 * "Cats looking for a home": the 3 newest available cats, on a white band. An urgent
 * cat among them gets the urgent card style ("Needs a home by …"). Hidden when nothing
 * is listed.
 */
export function RecentCats() {
  const recent = useApiResource("home:recent", (signal) => catsApi.search({ sort: "newest", limit: 3 }, signal));
  const data = recent.data;

  if (recent.error && !data) return null;
  if (data && data.items.length === 0) return null;

  const total = data?.pagination.total ?? 0;
  return (
    <HomeSection id="recent-heading" band="white" borders="y">
      <SectionHeader
        id="recent-heading"
        title="Cats looking for a home"
        description="Recently listed cats ready to meet thoughtful adopters."
        linkHref="/cats"
        linkLabel={data ? `Browse all ${total} ${total === 1 ? "cat" : "cats"}` : "Browse all cats"}
      />
      {!data ? (
        <CatGridSkeleton count={3} layout="home" />
      ) : (
        <CatGrid layout="home" label="Cats looking for a home">
          {data.items.map((cat) => (
            <li key={cat.id}>
              <CatCard cat={cat} />
            </li>
          ))}
        </CatGrid>
      )}
    </HomeSection>
  );
}

/** Two published adoption stories. Hidden until there are any. */
export function HappyTailsPreview() {
  const tails = useApiResource("home:happy-tails", (signal) => happyTailsApi.list({ limit: 2 }, signal));
  const items = tails.data?.items ?? [];
  if (items.length === 0) return null;

  return (
    <HomeSection id="tails-heading" band="cream" borders="top">
      <SectionHeader
        id="tails-heading"
        title="Happy Tails"
        description="Stories from cats who found their permanent homes through PawHome."
        linkHref="/happy-tails"
        linkLabel="Read all stories"
      />
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, alignItems: "stretch" }}>
        {items.map((tail) => (
          // Long stories are cut after 5 lines here; the Happy Tails page shows them in full.
          <HappyTailCard key={tail.id} tail={tail} headingLevel="h3" clampLines={5} sizes="(max-width: 900px) 100vw, 616px" />
        ))}
      </Box>
    </HomeSection>
  );
}
