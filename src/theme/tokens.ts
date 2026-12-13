/**
 * PawHome design system v1.0: the raw design tokens.
 *
 * Copied from the design system document (pawhome_design_system.md). This file is the
 * single place to change a colour, size or radius; theme.ts maps these values onto
 * MUI components. Light mode only for now (the dark palette is documented in the
 * design system but not used yet).
 */

export const color = {
  // Brand
  terracotta: "#B5583A", // action
  terracottaHover: "#9C4930", // hover, and terracotta text on light grounds (AA)
  terracottaSoft: "#F6E3DA",
  sage: "#6F8A6B", // reassurance
  sageDeep: "#4E6A4B",
  sageSoft: "#E5ECE1",

  // Grounds and surfaces
  ivory: "#FAF6EF", // page canvas
  cream: "#F3ECE1", // bands / low containers
  surfaceContainer: "#EFE7DA",
  surfaceContainerHigh: "#E7DED1",
  white: "#FFFFFF", // cards

  // Text
  charcoal: "#2B2724", // primary text
  textMuted: "#5E5650", // secondary text
  outline: "#857C74",

  // Borders
  borderSubtle: "#E7DED1",
  borderStrong: "#D3C7B6",

  // Feedback
  success: "#4E6A4B",
  successContainer: "#E5ECE1",
  warning: "#8A5A12",
  warningContainer: "#FBEBCB",
  error: "#B3261E",
  errorContainer: "#FBE1D9",
  info: "#3D5A73",

  // Adoption-specific
  adopted: "#6B4C7A",
  adoptedContainer: "#EEE6F2",
  urgent: "#A8402A",
  urgentContainer: "#FBE1D9",
} as const;

/** Each status: a strong colour (text/icon) on a tinted container. Always shown with a label. */
export type StatusTone = { main: string; container: string };

export const statusTone = {
  success: { main: color.success, container: color.successContainer },
  warning: { main: color.warning, container: color.warningContainer },
  adopted: { main: color.adopted, container: color.adoptedContainer },
  urgent: { main: color.urgent, container: color.urgentContainer },
  error: { main: color.error, container: color.errorContainer },
  info: { main: color.info, container: "#E3EAF0" },
  neutral: { main: color.textMuted, container: color.surfaceContainer },
} as const satisfies Record<string, StatusTone>;

export type StatusToneName = keyof typeof statusTone;

/** Font stacks. The CSS variables are set by next/font in app/layout.tsx. */
export const font = {
  heading: "var(--font-manrope), 'Manrope', system-ui, sans-serif",
  body: "var(--font-inter), 'Inter', system-ui, sans-serif",
  quote: "var(--font-newsreader), 'Newsreader', Georgia, serif",
  mono: "var(--font-spline-mono), 'Spline Sans Mono', ui-monospace, monospace",
} as const;

/** 4-point spacing scale, in px. MUI's spacing unit stays 8px: theme.spacing(0.5) = 4px. */
export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  section: 48,
  sectionLg: 64,
  sectionXl: 96,
  pageMargin: 24,
} as const;

export const radius = {
  sm: 8,
  md: 12, // inputs
  lg: 20, // cards
  full: 9999, // buttons, chips
} as const;

export const size = {
  topBarDesktop: 72,
  topBarMobile: 64,
  inputHeight: 48,
  minTouchTarget: 40,
} as const;

/** Two soft, warm-tinted shadows only. Borders do most of the separating. */
export const shadow = {
  soft: "0 1px 2px rgba(43, 39, 36, 0.06), 0 2px 8px rgba(43, 39, 36, 0.05)",
  raised: "0 4px 12px rgba(43, 39, 36, 0.08), 0 12px 32px rgba(43, 39, 36, 0.08)",
} as const;

export const motion = {
  stateChange: { duration: 120, easing: "ease-out" },
  surfaceEnter: { duration: 220, easing: "cubic-bezier(0.2, 0, 0, 1)" },
  surfaceExit: { duration: 150, easing: "cubic-bezier(0.3, 0, 1, 1)" },
} as const;

/** Cat photos lead every card at this ratio (4 : 3.4). */
export const photoAspectRatio = "4 / 3.4";
