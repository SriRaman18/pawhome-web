"use client";

import Box from "@mui/material/Box";
import Link from "next/link";
import { color, font } from "@/theme/tokens";

/**
 * The paw mark from public/brand/logo.svg, drawn inline.
 * (An SVG loaded through <img> can't use the page's web fonts, so the wordmark
 * is rendered as real text in Manrope next to this mark instead.)
 */
export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="6 6 44 44" aria-hidden focusable="false">
      <circle cx="28" cy="28" r="22" fill={color.terracotta} />
      <g fill="#FFFFFF">
        <ellipse cx="19.5" cy="22.5" rx="2.6" ry="3.4" transform="rotate(-14 19.5 22.5)" />
        <ellipse cx="25.2" cy="18.8" rx="2.5" ry="3.3" transform="rotate(-4 25.2 18.8)" />
        <ellipse cx="31.2" cy="18.8" rx="2.5" ry="3.3" transform="rotate(4 31.2 18.8)" />
        <ellipse cx="36.6" cy="22.5" rx="2.6" ry="3.4" transform="rotate(14 36.6 22.5)" />
        <path d="M28 24.5c-4.4 0-7.8 3.2-7.8 6.8 0 2.5 1.8 4.2 4.2 4.2 1.4 0 2.4-.5 3.6-.5s2.2.5 3.6.5c2.4 0 4.2-1.7 4.2-4.2 0-3.6-3.4-6.8-7.8-6.8z" />
      </g>
    </svg>
  );
}

/** Mark + "PawHome" wordmark, linking to Home. Proportions follow logo.svg. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <Box
      component={Link}
      href="/"
      aria-label="PawHome home"
      sx={{ display: "inline-flex", alignItems: "center", gap: 1, textDecoration: "none", flexShrink: 0 }}
    >
      <LogoMark size={size} />
      <Box
        component="span"
        sx={{
          fontFamily: font.heading,
          // title-lg, as in the design
          fontWeight: 700,
          fontSize: 18,
          lineHeight: "26px",
          color: color.charcoal,
        }}
      >
        PawHome
      </Box>
    </Box>
  );
}
