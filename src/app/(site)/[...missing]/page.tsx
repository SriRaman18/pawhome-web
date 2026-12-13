import type { Metadata } from "next";
import { notFound } from "next/navigation";

// not-found.tsx sets this too, but Next uses the matched route's metadata here.
export const metadata: Metadata = { title: "Page not found" };

/**
 * Catches every URL that no other route matches and shows app/not-found.tsx.
 *
 * Without it, clicking a link to an unknown URL makes Next.js fall back to a full
 * browser reload (there is no route to navigate to in the app). A reload restarts the
 * app: the login check runs again and the header flickers. With this route, unknown
 * URLs are handled like any page: the 404 page renders inside the running app.
 */
export default function MissingPage() {
  notFound();
}
