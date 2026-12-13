/**
 * Environment values the browser needs.
 *
 * Only variables starting with NEXT_PUBLIC_ reach the browser, and Next.js inlines them
 * at build time, so they must be read with the full literal name (no dynamic lookup).
 */
const apiUrl = process.env.NEXT_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error("NEXT_PUBLIC_API_URL is not set. Copy .env.example to .env.local and set it.");
}

export const env = {
  /** e.g. http://localhost:5000/api/v1 (no trailing slash). */
  apiUrl: apiUrl.replace(/\/+$/, ""),
  /** This site's public address, for absolute links in link previews. */
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
} as const;
