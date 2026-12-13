"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { toAppError } from "@/lib/api/errors";
import { collectAll, favouritesApi, myCatsApi } from "@/lib/api/favourites";
import { useAuth } from "@/lib/auth/AuthProvider";
import { currentPath, loginHref } from "@/lib/navigation";
import { useNotify } from "@/lib/notify/NotifyProvider";

/**
 * Knows which cats the logged-in user has saved, and which cats are their own.
 *
 * Search results (cat cards) don't say either, but every card needs to know whether
 * to show a filled heart, an empty heart, or no heart at all (you can't save your own
 * cat). So after login we load both lists once:
 *   GET /users/me/favourites  → saved cat ids
 *   GET /users/me/cats        → own cat ids
 * Saving and removing then update the list immediately ("optimistic update") and roll
 * back if the API refuses.
 */

type SavedCatsState = {
  /** The user these lists belong to. Lists for another user (or none) are ignored. */
  userId: string | null;
  saved: Set<string>;
  own: Set<string>;
  failed: boolean;
};

export type SavedCatsContextValue = {
  /** True once both lists are loaded for the current user. */
  isReady: boolean;
  isSaved: (catId: string) => boolean;
  isOwn: (catId: string) => boolean;
  isPending: (catId: string) => boolean;
  /**
   * Save (wasSaved = false) or unsave (wasSaved = true). Logged-out users are sent to
   * login first. Resolves to the saved state after the attempt (unchanged on failure).
   */
  toggle: (catId: string, displayName: string, wasSaved: boolean) => Promise<boolean>;
};

const SavedCatsContext = createContext<SavedCatsContextValue | null>(null);

const EMPTY: SavedCatsState = { userId: null, saved: new Set(), own: new Set(), failed: false };

export function SavedCatsProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();
  const router = useRouter();
  const notify = useNotify();
  const userId = status === "authenticated" && user ? user.id : null;

  const [state, setState] = useState<SavedCatsState>(EMPTY);
  const [pending, setPending] = useState<Set<string>>(new Set());

  // Load both lists when a user logs in (or a different user logs in).
  useEffect(() => {
    if (!userId) return;
    let active = true;
    Promise.all([
      collectAll((page) => favouritesApi.list(page), (item) => item.catId),
      collectAll((page) => myCatsApi.list(page), (cat) => cat.id),
    ]).then(
      ([savedIds, ownIds]) => {
        if (active) setState({ userId, saved: new Set(savedIds), own: new Set(ownIds), failed: false });
      },
      () => {
        // Hearts stay hidden; the cat details page still works from its own isSaved/isOwner.
        if (active) setState({ ...EMPTY, userId, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [userId]);

  // Lists loaded for someone else (or before logout) don't count.
  const current = state.userId === userId && userId !== null ? state : null;
  const isReady = Boolean(current && !current.failed);

  const toggle = useCallback(
    async (catId: string, displayName: string, wasSaved: boolean): Promise<boolean> => {
      if (!userId) {
        router.push(loginHref(currentPath()));
        return wasSaved;
      }
      if (pending.has(catId)) return wasSaved;

      const applySaved = (saved: boolean) =>
        setState((previous) => {
          if (previous.userId !== userId) return previous;
          const next = new Set(previous.saved);
          if (saved) next.add(catId);
          else next.delete(catId);
          return { ...previous, saved: next };
        });

      applySaved(!wasSaved);
      setPending((previous) => new Set(previous).add(catId));

      try {
        await (wasSaved ? favouritesApi.remove(catId) : favouritesApi.add(catId));
        notify(wasSaved ? `${displayName} removed from saved cats` : `${displayName} saved`);
        return !wasSaved;
      } catch (error) {
        applySaved(wasSaved);
        const appError = toAppError(error);
        if (appError.kind === "not_found") notify(`${displayName} is no longer available to save.`, "error");
        else if (appError.kind === "forbidden") notify("You can't save your own cat.", "error");
        else if (appError.kind !== "unauthorized" && appError.kind !== "suspended") notify(appError.message, "error");
        // (Session problems are handled globally by AuthProvider.)
        return wasSaved;
      } finally {
        setPending((previous) => {
          const next = new Set(previous);
          next.delete(catId);
          return next;
        });
      }
    },
    [userId, pending, router, notify],
  );

  const value = useMemo<SavedCatsContextValue>(
    () => ({
      isReady,
      isSaved: (catId) => Boolean(current?.saved.has(catId)),
      isOwn: (catId) => Boolean(current?.own.has(catId)),
      isPending: (catId) => pending.has(catId),
      toggle,
    }),
    [isReady, current, pending, toggle],
  );

  return <SavedCatsContext value={value}>{children}</SavedCatsContext>;
}

export function useSavedCats(): SavedCatsContextValue {
  const context = use(SavedCatsContext);
  if (!context) {
    throw new Error("useSavedCats must be used inside <SavedCatsProvider>");
  }
  return context;
}
