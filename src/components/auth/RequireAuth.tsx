"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { ErrorState } from "@/components/common/ErrorState";
import { LoadingState } from "@/components/common/LoadingState";
import { useAuth } from "@/lib/auth/AuthProvider";
import { currentPath, loginHref } from "@/lib/navigation";

/**
 * Shows its children only to a logged-in user.
 *
 * - While the session is being checked: a loading state (nothing private is rendered).
 * - Not logged in: redirect to /login?next=<this page>, so login returns here.
 * - API unreachable: an error with "Try again" (we don't know yet if they're logged in).
 *
 * This is a convenience for the user, not security: the backend checks the session
 * on every request, so a guarded page shows no private data without a valid cookie.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, sessionEnded, error, refresh } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If the session ended while the app was open, AuthProvider already redirected
    // (with ?reason=expired, or to /account-suspended). Don't redirect twice.
    if (status === "anonymous" && !sessionEnded) {
      router.replace(loginHref(currentPath()));
    }
  }, [status, sessionEnded, router]);

  if (status === "authenticated") {
    return <>{children}</>;
  }

  if (status === "error") {
    return (
      <ErrorState
        error={error}
        title="We couldn't check your session"
        onRetry={() => void refresh()}
      />
    );
  }

  return <LoadingState label={status === "loading" ? "Checking your session…" : "Redirecting to login…"} />;
}
