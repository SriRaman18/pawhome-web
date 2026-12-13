"use client";

import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { color } from "@/theme/tokens";
import { Logo } from "./Logo";

const COLUMNS = [
  {
    title: "Discover",
    links: [
      { label: "Explore cats", href: "/cats" },
      { label: "Urgent rehoming", href: "/cats?urgent=true&sort=urgent" },
      { label: "Happy Tails", href: "/happy-tails" },
    ],
  },
  {
    title: "Learn",
    links: [
      { label: "Adoption guide", href: "/adoption-guide" },
      { label: "Before you apply", href: "/adoption-guide#before-you-apply" },
      { label: "Handover checklist", href: "/adoption-guide#handover" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Create account", href: "/register" },
      { label: "List a cat", href: "/dashboard/listings/new" },
    ],
  },
];

const noSubscription = () => () => {};

/**
 * The current year, read in the browser only. (Reading the clock while the page is
 * prerendered on the server isn't allowed with Cache Components; the server HTML
 * just leaves the year out and the browser fills it in.)
 */
function useCurrentYear(): number | null {
  return useSyncExternalStore(
    noSubscription,
    () => new Date().getFullYear(),
    () => null,
  );
}

const labelSm = { fontSize: 12, lineHeight: "16px", fontWeight: 500, letterSpacing: "0.2px" } as const;

/** The sunken footer from the design (#EFE7DA). */
export function Footer() {
  const year = useCurrentYear();
  return (
    <Box component="footer" sx={{ bgcolor: color.surfaceContainer, borderTop: `1px solid ${color.borderSubtle}`, mt: "auto" }}>
      <Container maxWidth="lg" sx={{ py: 6, display: "flex", flexDirection: "column", gap: 4 }}>
        <Box sx={{ display: "grid", gap: 4, gridTemplateColumns: { xs: "1fr", md: "5fr 7fr" } }}>
          <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
            <Logo size={32} />
            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 384 }}>
              Every cat deserves a loving home. PawHome connects people rehoming cats with people ready to adopt —
              adoption only, never buying or selling.
            </Typography>
          </Box>

          <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(3, 1fr)" } }}>
            {COLUMNS.map((column) => (
              <Box component="nav" aria-label={column.title} key={column.title} sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                <Typography variant="overline" component="h2" color="text.secondary">
                  {column.title}
                </Typography>
                {column.links.map((link) => (
                  <MuiLink
                    key={link.label}
                    component={Link}
                    href={link.href}
                    underline="none"
                    variant="body2"
                    sx={{ color: color.charcoal, fontWeight: 400, "&:hover": { color: color.terracotta } }}
                  >
                    {link.label}
                  </MuiLink>
                ))}
              </Box>
            ))}
          </Box>
        </Box>

        <Box
          sx={{
            pt: 3,
            borderTop: `1px solid ${color.borderStrong}`,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            color: color.textMuted,
          }}
        >
          <Box component="span" sx={labelSm}>
            © {year ? `${year} ` : ""}PawHome
          </Box>
          <Box component="span" sx={labelSm}>
            Adoption-only platform · No payments · No buying or selling
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
