import type { ReactNode } from "react";
import { RequireAuth } from "@/components/auth/RequireAuth";

/**
 * Every page that needs a signed-in user: /dashboard/*, /profile, /applications/*.
 * "(account)" is a route group: it shares this guard without adding to the URL.
 * There is no sidebar (as in the designs): the dashboard's pill links and the
 * header's account menu lead to the other account pages. Each page sets its own
 * width with <AccountPage>.
 */
export default function AccountLayout({ children }: { children: ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}
