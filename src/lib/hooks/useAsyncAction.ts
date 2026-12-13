"use client";

import { useCallback, useRef, useState } from "react";
import { toAppError, type AppError } from "@/lib/api/errors";

/**
 * Runs a user action (a button press that calls the API) and tracks its progress.
 *
 *   const save = useAsyncAction(() => favouritesApi.add(catId));
 *   <Button loading={save.isPending} onClick={() => save.run()}>Save</Button>
 *   {save.error && <Alert severity="error">{save.error.message}</Alert>}
 *
 * - Ignores extra clicks while the action is running (no double submissions).
 * - `run()` resolves to the result, or to `undefined` if it failed; the error is in `error`.
 */
export function useAsyncAction<TArgs extends unknown[], TResult>(action: (...args: TArgs) => Promise<TResult>) {
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const runningRef = useRef(false);

  const run = useCallback(
    async (...args: TArgs): Promise<TResult | undefined> => {
      if (runningRef.current) {
        return undefined;
      }
      runningRef.current = true;
      setIsPending(true);
      setError(null);
      try {
        return await action(...args);
      } catch (caught) {
        setError(toAppError(caught));
        return undefined;
      } finally {
        runningRef.current = false;
        setIsPending(false);
      }
    },
    [action],
  );

  const reset = useCallback(() => setError(null), []);

  return { run, isPending, error, reset };
}
