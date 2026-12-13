/**
 * Helpers for "send the user to login, then bring them back".
 *
 * The return path travels in the URL (?next=/cats/123), so it must be validated:
 * otherwise a crafted link like /login?next=https://evil.example could send users
 * to another site after they log in (an "open redirect").
 */

export const DEFAULT_AFTER_LOGIN = "/dashboard";

export type LoginReason = "expired";

/** Accepts only same-site paths such as "/cats/123?x=1". */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return null;
  }
  // Never return to the auth pages themselves.
  if (value === "/login" || value.startsWith("/login?") || value === "/register" || value.startsWith("/register?")) {
    return null;
  }
  return value;
}

export function loginHref(returnTo?: string | null, reason?: LoginReason): string {
  const params = new URLSearchParams();
  const next = safeReturnPath(returnTo);
  if (next) params.set("next", next);
  if (reason) params.set("reason", reason);
  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}

/** The current browser path including the query string (client only). */
export function currentPath(): string {
  return `${window.location.pathname}${window.location.search}`;
}
