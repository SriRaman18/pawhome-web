import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import type { Metadata } from "next";
import { Inter, Manrope, Newsreader, Spline_Sans_Mono } from "next/font/google";
import { env } from "@/config/env";
import { Providers } from "./providers";
import "./globals.css";

// Design system fonts. Self-hosted by Next.js at build time and exposed as CSS variables,
// which the theme reads (src/theme/tokens.ts → font).
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", weight: ["600", "700", "800"] });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
// Only for Happy Tails story quotes.
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-newsreader", weight: "400", style: "italic" });
const splineMono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-spline-mono", weight: "500" });

const fontVariables = [manrope, inter, newsreader, splineMono].map((loadedFont) => loadedFont.variable).join(" ");

export const metadata: Metadata = {
  // Lets Next.js turn opengraph-image.png into a full URL for link previews.
  metadataBase: new URL(env.siteUrl),
  title: { default: "PawHome · Cat adoption and rehoming", template: "%s · PawHome" },
  description: "PawHome connects people who need to rehome a cat with people ready to adopt one.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className={fontVariables}>
      <body>
        {/* First stop for keyboard users: jumps past the header. Every layout's <main> has
            id="main-content". Hidden until it receives focus (globals.css). */}
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        {/* Collects MUI's Emotion styles during server rendering, in the right order. */}
        <AppRouterCacheProvider>
          {/* Page chrome lives in the route-group layouts: (site) has the full header and
              footer, (auth) the minimal sign-in header. */}
          <Providers>{children}</Providers>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
