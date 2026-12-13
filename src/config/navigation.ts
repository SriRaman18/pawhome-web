/**
 * Every navigation destination in one place, so the header, the mobile drawer,
 * the account sidebar and the footer stay consistent.
 *
 * Design system: the primary links stay identical for guests and signed-in users,
 * so the public site and the app feel like one product. The logo links to Home.
 */

export type NavItem = {
  label: string;
  href: string;
  /** Match nested routes too (e.g. /cats/123 highlights "Explore cats"). */
  matchPrefix?: boolean;
};

/** Primary links in the top bar, for everyone. */
export const MAIN_NAV: NavItem[] = [
  { label: "Explore cats", href: "/cats", matchPrefix: true },
  { label: "Happy Tails", href: "/happy-tails", matchPrefix: true },
  { label: "Adoption guide", href: "/adoption-guide" },
];

/** Mobile drawer and footer also list Home explicitly. */
export const SITE_NAV: NavItem[] = [{ label: "Home", href: "/" }, ...MAIN_NAV];

/** The logged-in user's own area (sidebar, account menu, mobile drawer). */
export const ACCOUNT_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "My listings", href: "/dashboard/listings", matchPrefix: true },
  { label: "My applications", href: "/dashboard/applications", matchPrefix: true },
  { label: "Saved cats", href: "/dashboard/favourites" },
  { label: "Profile", href: "/profile", matchPrefix: true },
];

export function isActive(item: NavItem, pathname: string | null): boolean {
  if (!pathname) return false;
  if (pathname === item.href) return true;
  return Boolean(item.matchPrefix) && pathname.startsWith(`${item.href}/`);
}
