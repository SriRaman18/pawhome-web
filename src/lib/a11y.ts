/**
 * Hidden on screen, still read by screen readers (live regions, extra context).
 *
 * Sizes are strings on purpose: in MUI's `sx`, a number from 0 to 1 is a fraction,
 * so `width: 1` means 100%, not 1px. A 100%-wide hidden element can stick out of its
 * container and make the whole page scroll sideways.
 */
export const visuallyHidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
} as const;
