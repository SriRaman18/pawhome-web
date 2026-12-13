/**
 * A tiny event channel between the API client and the AuthProvider.
 *
 * The Axios client is plain TypeScript (not React), so it can't call React state
 * setters or the router. Instead it announces "the session ended" here, and the
 * AuthProvider (a React component) listens and clears the user / redirects.
 */

export type SessionEvent = "expired" | "suspended";

type Listener = (event: SessionEvent) => void;

const listeners = new Set<Listener>();

export function onSessionEvent(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitSessionEvent(event: SessionEvent): void {
  for (const listener of listeners) {
    listener(event);
  }
}
