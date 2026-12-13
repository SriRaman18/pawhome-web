import type { Metadata } from "next";
import { DashboardView } from "./DashboardView";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Signed-in only: <RequireAuth> shows this page after the session check in the browser,
 * so it is never part of the instant (prefetched) UI. Tells Next not to expect that.
 */
export const instant = false;

/** /dashboard: "Your turn" and "Waiting on others" from GET /users/me/dashboard. */
export default function DashboardPage() {
  return <DashboardView />;
}
