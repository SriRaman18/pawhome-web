"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { authApi } from "@/lib/api/auth";
import { AppError, toAppError } from "@/lib/api/errors";
import type { CurrentUser } from "@/lib/api/types";
import { currentPath, loginHref } from "@/lib/navigation";
import { onSessionEvent, type SessionEvent } from "./sessionEvents";

/**
 * Holds "who is logged in" for the whole app.
 *
 * The session itself is the backend's HTTP-only cookie, which JavaScript can't read.
 * So on start-up we ask the backend (GET /users/me):
 *   200 → authenticated,  401 → anonymous,  no answer → error (offer a retry).
 * After that, the API client tells us when the session ends (sessionEvents.ts):
 *   expired   → forget the user and go to /login?next=<this page>&reason=expired
 *   suspended → forget the user and go to /account-suspended
 *
 * Nothing about the user is persisted in the browser; a page refresh asks again.
 */

export type AuthStatus = "loading" | "authenticated" | "anonymous" | "error";

type AuthState = {
  status: AuthStatus;
  user: CurrentUser | null;
  /** Why the last session ended, if it ended while the app was open. */
  sessionEnded: SessionEvent | null;
  /** Set when the start-up check couldn't reach the API. */
  error: AppError | null;
};

export type AuthContextValue = AuthState & {
  /** Store the user returned by login, register or a profile update. */
  setUser: (user: CurrentUser) => void;
  /** Ask the backend again who is logged in. */
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const INITIAL_STATE: AuthState = { status: "loading", user: null, sessionEnded: null, error: null };

/** Asks the backend who is logged in and translates the answer into an AuthState. */
async function checkSession(): Promise<AuthState> {
  try {
    const user = await authApi.getSessionUser();
    return { status: "authenticated", user, sessionEnded: null, error: null };
  } catch (error) {
    const appError = toAppError(error);
    if (appError.kind === "unauthorized") {
      return { status: "anonymous", user: null, sessionEnded: null, error: null };
    }
    if (appError.kind === "suspended") {
      // The backend has already cleared the cookie.
      return { status: "anonymous", user: null, sessionEnded: "suspended", error: null };
    }
    return { status: "error", user: null, sessionEnded: null, error: appError };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>(INITIAL_STATE);
  // Several requests can fail at once; redirect only once.
  const redirectingRef = useRef(false);

  const applySession = useCallback(
    (next: AuthState) => {
      setState(next);
      if (next.sessionEnded === "suspended") {
        router.replace("/account-suspended");
      }
    },
    [router],
  );

  // Restore the session once when the app starts. The state is set in the promise
  // callback, when the backend answers (syncing React with an external system).
  useEffect(() => {
    let active = true;
    checkSession().then((next) => {
      if (active) applySession(next);
    });
    return () => {
      active = false;
    };
  }, [applySession]);

  // React to sessions ending while the app is open.
  useEffect(() => {
    return onSessionEvent((event) => {
      setState({ status: "anonymous", user: null, sessionEnded: event, error: null });
      if (redirectingRef.current) {
        return;
      }
      redirectingRef.current = true;
      if (event === "suspended") {
        router.replace("/account-suspended");
      } else {
        router.replace(loginHref(currentPath(), "expired"));
      }
    });
  }, [router]);

  const setUser = useCallback((user: CurrentUser) => {
    redirectingRef.current = false;
    setState({ status: "authenticated", user, sessionEnded: null, error: null });
  }, []);

  const refresh = useCallback(async () => {
    setState((previous) => ({ ...previous, status: "loading", error: null }));
    applySession(await checkSession());
  }, [applySession]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if the request fails, forget the user locally. The cookie is HTTP-only,
      // so only the backend can delete it; the next request will reveal its state.
    }
    redirectingRef.current = false;
    setState({ status: "anonymous", user: null, sessionEnded: null, error: null });
    router.replace("/");
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, setUser, refresh, logout }),
    [state, setUser, refresh, logout],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = use(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside <AuthProvider>");
  }
  return context;
}
