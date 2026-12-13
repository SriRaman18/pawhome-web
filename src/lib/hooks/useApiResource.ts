"use client";

import axios from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import { toAppError, type AppError } from "@/lib/api/errors";

/**
 * Loads data from the API for a screen and keeps it in local state.
 *
 *   const { data, error, isLoading, reload } = useApiResource(
 *     `cat:${catId}`,                          // a key: when it changes, data is reloaded
 *     (signal) => catsApi.get(catId, signal),  // how to load it
 *   );
 *
 * - Pass `null` as the key to wait (e.g. until the user is known).
 * - A new key cancels the previous request, so a slow old answer can't overwrite a new one.
 * - `reload()` fetches again (after a mutation, or after 409 STATE_CHANGED).
 * - `setData()` replaces the data directly, e.g. with the fresh resource an action returned.
 */

export type ApiResource<T> = {
  data: T | null;
  error: AppError | null;
  /** True while there is no data yet. */
  isLoading: boolean;
  /** True while reloading data that is already shown. */
  isRefreshing: boolean;
  reload: () => void;
  setData: (data: T) => void;
};

type ResourceState<T> = {
  key: string | null;
  data: T | null;
  error: AppError | null;
  pending: boolean;
};

export function useApiResource<T>(key: string | null, fetcher: (signal: AbortSignal) => Promise<T>): ApiResource<T> {
  const [state, setState] = useState<ResourceState<T>>({ key, data: null, error: null, pending: key !== null });
  const [reloadCount, setReloadCount] = useState(0);

  // Always call the latest fetcher without making it an effect dependency
  // (it is usually an inline function, recreated on every render).
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  // When the key changes, drop the old data during render (React's recommended way to
  // reset state from props) so the screen never shows the previous resource.
  if (state.key !== key) {
    setState({ key, data: null, error: null, pending: key !== null });
  }

  useEffect(() => {
    if (key === null) {
      return;
    }
    const controller = new AbortController();

    fetcherRef.current(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setState({ key, data, error: null, pending: false });
        }
      },
      (error: unknown) => {
        if (controller.signal.aborted || axios.isCancel(error)) {
          return;
        }
        // Keep showing the previous data (if any) next to the error.
        setState((previous) => ({ ...previous, error: toAppError(error), pending: false }));
      },
    );

    return () => controller.abort();
  }, [key, reloadCount]);

  const reload = useCallback(() => {
    setState((previous) => ({ ...previous, pending: true, error: null }));
    setReloadCount((count) => count + 1);
  }, []);

  const setData = useCallback((data: T) => {
    setState((previous) => ({ ...previous, data, error: null, pending: false }));
  }, []);

  return {
    data: state.data,
    error: state.error,
    isLoading: state.pending && state.data === null,
    isRefreshing: state.pending && state.data !== null,
    reload,
    setData,
  };
}
