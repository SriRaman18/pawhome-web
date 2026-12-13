import type { Metadata } from "next";
import { ProfileView } from "./ProfileView";

export const metadata: Metadata = { title: "Profile" };

/**
 * Signed-in only: <RequireAuth> shows this page after the session check in the browser,
 * so it is never part of the instant (prefetched) UI. Tells Next not to expect that.
 */
export const instant = false;

/** /profile: public caregiver details, profile photo and password. */
export default function ProfilePage() {
  return <ProfileView />;
}
