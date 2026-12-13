import Box from "@mui/material/Box";
import type { ReactElement } from "react";
import { radius, statusTone, type StatusToneName } from "@/theme/tokens";

/**
 * A status label in the design-system style: a small coloured dot plus text, on a
 * tinted pill. Colour is never the only signal; the label always says the status.
 * Tones: success (sage), warning (amber), adopted (plum), urgent (brick), error, info, neutral.
 */
export function StatusChip({
  label,
  tone,
  icon,
  size = "medium",
  overlay = false,
}: {
  label: string;
  tone: StatusToneName;
  /** Replaces the dot (e.g. a clock icon for "Urgent"). */
  icon?: ReactElement;
  /** small = label-sm (cards), medium = label-md (details pages). */
  size?: "small" | "medium";
  /** On top of a photo: adds a thin white edge so the chip stays legible. */
  overlay?: boolean;
}) {
  const { main, container } = statusTone[tone];
  const small = size === "small";
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 0.75,
        height: small ? 24 : 26,
        px: small ? 1.25 : 1.5,
        borderRadius: `${radius.full}px`,
        bgcolor: container,
        color: main,
        // label-sm on cards, label-md on details
        fontWeight: small ? 500 : 600,
        fontSize: small ? 12 : 13,
        letterSpacing: small ? "0.2px" : "0.1px",
        lineHeight: 1,
        whiteSpace: "nowrap",
        "& svg": { fontSize: small ? 14 : 16 },
        ...(overlay && { boxShadow: "0 0 0 1px rgba(255,255,255,0.7)" }),
      }}
    >
      {icon ?? (
        <Box component="span" aria-hidden sx={{ width: small ? 6 : 8, height: small ? 6 : 8, borderRadius: "50%", bgcolor: main }} />
      )}
      {label}
    </Box>
  );
}
