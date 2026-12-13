"use client";

import ArrowBackIcon from "@mui/icons-material/ArrowBackRounded";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import MuiLink from "@mui/material/Link";
import Link from "next/link";
import { color } from "@/theme/tokens";
import { Logo } from "./Logo";

/**
 * The design's "focused task" header (listing editor, apply to adopt): a way back on the
 * left and the logo on the right, no site navigation. `width` matches the page below.
 */
export function FocusedHeader({ backHref, backLabel, width = 896 }: { backHref: string; backLabel: string; width?: number }) {
  return (
    <Box
      component="header"
      sx={{ position: "sticky", top: 0, zIndex: 30, bgcolor: color.ivory, borderBottom: `1px solid ${color.borderSubtle}` }}
    >
      <Container
        maxWidth={false}
        sx={{ maxWidth: width, height: 72, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}
      >
        <MuiLink
          component={Link}
          href={backHref}
          underline="none"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            gap: 0.75,
            fontSize: 15,
            lineHeight: "20px",
            fontWeight: 600,
            color: color.textMuted,
            "&:hover": { color: color.terracottaHover },
          }}
        >
          <ArrowBackIcon aria-hidden sx={{ fontSize: 18 }} />
          {backLabel}
        </MuiLink>
        <Logo size={32} />
      </Container>
    </Box>
  );
}
