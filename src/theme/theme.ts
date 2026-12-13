"use client";

import { createTheme, type Shadows } from "@mui/material/styles";
import NextLink from "next/link";
import type { CSSProperties } from "react";
import { color, font, motion, radius, shadow, size, space, statusTone } from "./tokens";

/**
 * PawHome MUI theme, built from the design tokens in tokens.ts.
 *
 * How the design system maps onto MUI:
 *   Typography  display-lg → h1, headline-lg → h2, headline-md → h3, headline-sm → h4,
 *               title-lg → h5, title-md → h6/subtitle1, label-lg → subtitle2/button,
 *               body-md → body1, body-sm → body2, label-sm → caption, overline → overline,
 *               plus custom variants: bodyLarge, labelMedium, quote, mono.
 *   Shapes      inputs 12px, cards 20px, buttons and chips pill-shaped.
 *   Depth       two warm shadows: "soft" (elevation 1–4) and "raised" (5+: menus, dialogs).
 */

// ---------- TypeScript: our extra palette keys and typography variants ----------

declare module "@mui/material/styles" {
  interface Palette {
    surface: { cream: string; container: string; containerHigh: string };
    border: { subtle: string; strong: string };
  }
  interface PaletteOptions {
    surface?: { cream: string; container: string; containerHigh: string };
    border?: { subtle: string; strong: string };
  }
  interface TypographyVariants {
    bodyLarge: CSSProperties;
    labelMedium: CSSProperties;
    quote: CSSProperties;
    mono: CSSProperties;
  }
  interface TypographyVariantsOptions {
    bodyLarge?: CSSProperties;
    labelMedium?: CSSProperties;
    quote?: CSSProperties;
    mono?: CSSProperties;
  }
}

declare module "@mui/material/Typography" {
  interface TypographyPropsVariantOverrides {
    bodyLarge: true;
    labelMedium: true;
    quote: true;
    mono: true;
  }
}

// ---------- Helpers ----------

/** Below this width the "-mobile" type sizes apply (MUI "md" breakpoint = 900px). */
const MOBILE = "@media (max-width:899.95px)";

const px = (value: number) => `${value}px`;

const focusRing = {
  outline: `2px solid ${color.terracotta}`,
  outlineOffset: 2,
};

// MUI expects 25 shadow levels. The design system has two.
const shadows = [
  "none",
  ...Array.from({ length: 4 }, () => shadow.soft),
  ...Array.from({ length: 20 }, () => shadow.raised),
] as Shadows;

// ---------- Theme ----------

export const theme = createTheme({
  cssVariables: true,
  palette: {
    mode: "light",
    primary: {
      main: color.terracotta,
      dark: color.terracottaHover,
      light: color.terracottaSoft,
      contrastText: color.white,
    },
    // Sage, the "reassurance" colour. The deep tone keeps white text readable (AA).
    secondary: { main: color.sageDeep, dark: color.sageDeep, light: color.sage, contrastText: color.white },
    success: { main: color.success, light: color.successContainer, contrastText: color.white },
    warning: { main: color.warning, light: color.warningContainer, contrastText: color.white },
    error: { main: color.error, light: color.errorContainer, contrastText: color.white },
    info: { main: color.info, contrastText: color.white },
    background: { default: color.ivory, paper: color.white },
    text: { primary: color.charcoal, secondary: color.textMuted, disabled: color.outline },
    divider: color.borderSubtle,
    surface: { cream: color.cream, container: color.surfaceContainer, containerHigh: color.surfaceContainerHigh },
    border: { subtle: color.borderSubtle, strong: color.borderStrong },
  },

  shape: { borderRadius: radius.md },
  shadows,

  transitions: {
    duration: {
      shortest: motion.stateChange.duration,
      shorter: motion.surfaceExit.duration,
      short: 180,
      standard: motion.surfaceEnter.duration,
      complex: 300,
      enteringScreen: motion.surfaceEnter.duration,
      leavingScreen: motion.surfaceExit.duration,
    },
    easing: {
      easeInOut: motion.surfaceEnter.easing,
      easeOut: motion.surfaceEnter.easing,
      easeIn: motion.surfaceExit.easing,
      sharp: motion.surfaceExit.easing,
    },
  },

  typography: {
    fontFamily: font.body,
    // display-lg
    h1: {
      fontFamily: font.heading,
      fontWeight: 800,
      fontSize: px(60),
      lineHeight: px(66),
      letterSpacing: "-0.5px",
      [MOBILE]: { fontSize: px(32), lineHeight: px(38), letterSpacing: "-0.25px" },
    },
    // headline-lg
    h2: {
      fontFamily: font.heading,
      fontWeight: 700,
      fontSize: px(40),
      lineHeight: px(48),
      letterSpacing: "-0.25px",
      [MOBILE]: { fontSize: px(28), lineHeight: px(34), letterSpacing: "-0.2px" },
    },
    // headline-md (no mobile size in the design system; scaled down proportionally)
    h3: {
      fontFamily: font.heading,
      fontWeight: 700,
      fontSize: px(30),
      lineHeight: px(38),
      letterSpacing: "-0.15px",
      [MOBILE]: { fontSize: px(24), lineHeight: px(32) },
    },
    // headline-sm
    h4: { fontFamily: font.heading, fontWeight: 600, fontSize: px(22), lineHeight: px(30) },
    // title-lg
    h5: { fontFamily: font.heading, fontWeight: 700, fontSize: px(18), lineHeight: px(26) },
    // title-md
    h6: { fontFamily: font.body, fontWeight: 600, fontSize: px(16), lineHeight: px(24) },
    subtitle1: { fontFamily: font.body, fontWeight: 600, fontSize: px(16), lineHeight: px(24) },
    // label-lg
    subtitle2: { fontFamily: font.body, fontWeight: 600, fontSize: px(15), lineHeight: px(20) },
    // body-md / body-sm
    body1: { fontSize: px(16), lineHeight: px(24) },
    body2: { fontSize: px(14), lineHeight: px(21) },
    // label-lg
    button: { fontWeight: 600, fontSize: px(15), lineHeight: px(20), textTransform: "none" },
    // label-sm
    caption: { fontWeight: 500, fontSize: px(12), lineHeight: px(16), letterSpacing: "0.2px" },
    overline: {
      fontWeight: 600,
      fontSize: px(12),
      lineHeight: px(16),
      letterSpacing: "0.96px",
      textTransform: "uppercase",
    },
    // Custom variants
    bodyLarge: { fontFamily: font.body, fontSize: px(18), lineHeight: px(28) },
    labelMedium: { fontFamily: font.body, fontWeight: 600, fontSize: px(13), lineHeight: px(18), letterSpacing: "0.1px" },
    // quote-lg: only for Happy Tails stories.
    quote: { fontFamily: font.quote, fontStyle: "italic", fontWeight: 400, fontSize: px(22), lineHeight: px(32) },
    mono: { fontFamily: font.mono, fontWeight: 500, fontSize: px(13), lineHeight: px(18) },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: color.ivory, WebkitFontSmoothing: "antialiased" },
        // Calm motion: honour the user's "reduce motion" setting everywhere.
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": {
            animationDuration: "0.01ms !important",
            animationIterationCount: "1 !important",
            transitionDuration: "0.01ms !important",
            scrollBehavior: "auto !important",
          },
        },
      },
    },

    MuiTypography: {
      defaultProps: {
        variantMapping: { bodyLarge: "p", labelMedium: "span", quote: "p", mono: "span" },
      },
    },

    // Buttons and links with an `href` navigate with Next.js <Link> (client-side, prefetched),
    // so any page can simply write <Button href="/cats">.
    MuiButtonBase: {
      defaultProps: { LinkComponent: NextLink },
      styleOverrides: { root: { "&.Mui-focusVisible": focusRing } },
    },
    MuiLink: {
      defaultProps: { component: NextLink, underline: "hover" },
      styleOverrides: { root: { color: color.terracottaHover, fontWeight: 600 } },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: radius.full,
          minHeight: 44,
          paddingInline: space.lg,
          transition: `background-color ${motion.stateChange.duration}ms ${motion.stateChange.easing}, border-color ${motion.stateChange.duration}ms ${motion.stateChange.easing}, color ${motion.stateChange.duration}ms ${motion.stateChange.easing}`,
        },
        sizeSmall: { minHeight: size.minTouchTarget, paddingInline: space.md },
        sizeLarge: { minHeight: 52, paddingInline: space.xl, fontSize: px(16) },
        outlined: { borderColor: color.borderStrong, backgroundColor: color.white },
      },
      // MUI 9 style: per-variant + colour rules are matched on props.
      variants: [
        {
          props: { variant: "outlined", color: "primary" },
          style: {
            color: color.terracottaHover,
            "&:hover": { borderColor: color.terracotta, backgroundColor: color.terracottaSoft },
          },
        },
        {
          props: { variant: "outlined", color: "inherit" },
          style: { "&:hover": { backgroundColor: color.cream } },
        },
        {
          props: { variant: "text", color: "primary" },
          style: { color: color.terracottaHover },
        },
        {
          // Design: primary buttons are the deeper terracotta, lightening on hover.
          props: { variant: "contained", color: "primary" },
          style: {
            backgroundColor: color.terracottaHover,
            "&:hover": { backgroundColor: color.terracotta },
          },
        },
      ],
    },

    MuiIconButton: {
      styleOverrides: { root: { minWidth: size.minTouchTarget, minHeight: size.minTouchTarget } },
    },

    MuiPaper: {
      styleOverrides: { outlined: { borderColor: color.borderSubtle } },
    },

    MuiCard: {
      defaultProps: { variant: "outlined" },
      styleOverrides: {
        root: { borderRadius: radius.lg, backgroundColor: color.white, borderColor: color.borderSubtle },
      },
    },

    MuiChip: {
      styleOverrides: {
        root: { borderRadius: radius.full, height: 28, fontSize: px(13), fontWeight: 600, letterSpacing: "0.1px" },
        sizeSmall: { height: 24, fontSize: px(12) },
      },
    },

    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          backgroundColor: color.white,
          minHeight: size.inputHeight,
          // Design: inputs have the subtle border; it darkens on hover and turns terracotta on focus.
          "& .MuiOutlinedInput-notchedOutline": { borderColor: color.borderSubtle },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: color.borderStrong },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: color.terracotta, borderWidth: 2 },
          "&.Mui-error .MuiOutlinedInput-notchedOutline": { borderColor: color.error },
        },
        input: { padding: `${space.sm + 4}px ${space.md}px` },
      },
    },
    MuiInputLabel: {
      styleOverrides: { root: { color: color.textMuted, "&.Mui-focused": { color: color.terracottaHover } } },
    },
    MuiTextField: {
      defaultProps: { fullWidth: true },
    },
    MuiFormHelperText: {
      // label-sm, right under the field
      styleOverrides: { root: { marginInline: 0, marginTop: 6, fontSize: px(12), lineHeight: px(16), fontWeight: 500, letterSpacing: "0.2px" } },
    },

    MuiTabs: {
      styleOverrides: {
        root: { minHeight: 48, borderBottom: `1px solid ${color.borderSubtle}` },
        indicator: { height: 3, borderRadius: "3px 3px 0 0", backgroundColor: color.terracotta },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 48,
          textTransform: "none",
          fontWeight: 600,
          fontSize: px(15),
          color: color.textMuted,
          "&.Mui-selected": { color: color.charcoal },
        },
      },
    },

    MuiAppBar: {
      defaultProps: { elevation: 0, color: "inherit" },
      styleOverrides: {
        root: {
          backgroundColor: color.ivory,
          borderBottom: `1px solid ${color.borderSubtle}`,
          color: color.charcoal,
        },
      },
    },
    MuiToolbar: {
      styleOverrides: {
        root: {
          minHeight: size.topBarMobile,
          "@media (min-width:900px)": { minHeight: size.topBarDesktop },
        },
      },
    },

    MuiContainer: {
      styleOverrides: {
        root: { paddingLeft: space.pageMargin, paddingRight: space.pageMargin },
        // Design pages are 1280px wide (Tailwind max-w-7xl).
        maxWidthLg: { "@media (min-width:1200px)": { maxWidth: 1280 } },
      },
    },

    MuiDialog: {
      styleOverrides: {
        // The design's "consequence dialog": white card, strong border, 24px padding.
        paper: { borderRadius: radius.lg, border: `1px solid ${color.borderStrong}`, boxShadow: shadow.raised },
      },
    },
    MuiMenu: {
      styleOverrides: { paper: { borderRadius: radius.md, border: `1px solid ${color.borderSubtle}` } },
    },

    MuiAlert: {
      styleOverrides: {
        // Inline banners from the design: 20px corners, subtle border, 16px padding,
        // a 20px icon, the title in label-md and the text in body-sm.
        root: {
          borderRadius: radius.lg,
          border: `1px solid ${color.borderSubtle}`,
          alignItems: "flex-start",
          padding: "16px",
          gap: "10px",
          fontSize: px(14),
          lineHeight: "21px",
        },
        icon: { marginRight: 0, padding: "1px 0 0", fontSize: px(20), opacity: 1 },
        message: { padding: 0, overflow: "visible" },
      },
      // Alerts use the design system's status containers.
      variants: (
        [
          ["success", statusTone.success.container, statusTone.success.main, statusTone.success.main],
          ["warning", statusTone.warning.container, statusTone.warning.main, statusTone.warning.main],
          ["error", statusTone.error.container, statusTone.error.main, statusTone.error.main],
          // Info: a light blue-grey wash with normal text and a blue icon.
          ["info", "rgba(61, 90, 115, 0.1)", color.charcoal, statusTone.info.main],
        ] as const
      ).map(([severity, background, text, icon]) => ({
        props: { variant: "standard" as const, severity },
        style: {
          backgroundColor: background,
          color: text,
          "& .MuiAlert-icon": { color: icon },
        },
      })),
    },
    MuiAlertTitle: {
      styleOverrides: {
        root: { margin: 0, fontSize: px(13), lineHeight: "18px", fontWeight: 600, letterSpacing: "0.1px" },
      },
    },

    MuiTooltip: {
      styleOverrides: { tooltip: { backgroundColor: color.charcoal, fontSize: px(13), borderRadius: radius.sm } },
    },

    MuiSkeleton: {
      styleOverrides: { root: { backgroundColor: color.surfaceContainer } },
    },

    MuiDivider: {
      styleOverrides: { root: { borderColor: color.borderSubtle } },
    },
  },
});
