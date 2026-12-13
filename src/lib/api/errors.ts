import axios from "axios";
import type { ApiErrorBody, ApiErrorCode, ApiFieldError } from "./types";

/**
 * Turns anything a request can throw into one predictable `AppError`.
 *
 * Screens never inspect Axios errors directly: they read `error.kind` to choose
 * what to show and `error.message` for wording that is safe to display.
 */

/** Broad categories the UI reacts to. */
export type AppErrorKind =
  | "network" // no response at all (offline, API down, CORS)
  | "validation" // 400: show field messages
  | "unauthorized" // 401: session missing or expired
  | "suspended" // 403 for a suspended account
  | "forbidden" // other 403
  | "not_found" // 404
  | "state_changed" // 409 STATE_CHANGED: refresh and show the latest state
  | "duplicate" // 409 DUPLICATE_RESOURCE
  | "rate_limited" // 429
  | "server"; // 5xx and anything unexpected

/**
 * The backend sends suspended accounts a plain 403 FORBIDDEN with this exact message
 * (backend: middleware/authenticate.ts and auth.service.ts). It has no separate code,
 * so the message is the only way to recognise it. Keep both in sync.
 */
export const SUSPENDED_ACCOUNT_MESSAGE = "This account has been suspended";

const FRIENDLY_MESSAGES: Partial<Record<AppErrorKind, string>> = {
  network: "We couldn't reach PawHome. Check your internet connection and try again.",
  unauthorized: "Your session has expired. Please log in again.",
  suspended: "This account has been suspended.",
  rate_limited: "Too many requests. Please wait a minute and try again.",
  server: "Something went wrong on our side. Please try again.",
};

export class AppError extends Error {
  readonly kind: AppErrorKind;
  /** HTTP status, or null when there was no response. */
  readonly status: number | null;
  readonly code: ApiErrorCode | null;
  /** Field problems from a 400, keyed by form path ("phone", "location.city"). */
  readonly fieldErrors: Record<string, string>;
  /** On STATE_CHANGED: the fresh resource the backend sent back. */
  readonly details: unknown;

  constructor(options: {
    kind: AppErrorKind;
    message: string;
    status?: number | null;
    code?: ApiErrorCode | null;
    fieldErrors?: Record<string, string>;
    details?: unknown;
  }) {
    super(options.message);
    this.name = "AppError";
    this.kind = options.kind;
    this.status = options.status ?? null;
    this.code = options.code ?? null;
    this.fieldErrors = options.fieldErrors ?? {};
    this.details = options.details;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof (value as ApiErrorBody).error?.code === "string"
  );
}

/** "body.location.city" → "location.city" (the name used in our forms). */
function toFormPath(path: string): string {
  return path.replace(/^(body|query|params)\./, "");
}

function toFieldErrors(fields: ApiFieldError[] | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  for (const field of fields ?? []) {
    const key = toFormPath(field.path);
    // Keep the first message per field: it is usually the most relevant one.
    if (!(key in result)) {
      result[key] = field.message;
    }
  }
  return result;
}

function kindFor(status: number, code: ApiErrorCode, message: string): AppErrorKind {
  if (status === 400) return "validation";
  if (status === 401) return "unauthorized";
  if (status === 403) return message === SUSPENDED_ACCOUNT_MESSAGE ? "suspended" : "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return code === "STATE_CHANGED" ? "state_changed" : "duplicate";
  if (status === 429) return "rate_limited";
  return "server";
}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    // No response: the request never reached the API, or the browser blocked it.
    if (!error.response) {
      return new AppError({ kind: "network", message: FRIENDLY_MESSAGES.network! });
    }

    const { status, data } = error.response;
    if (isApiErrorBody(data)) {
      const { code, message, fields, details } = data.error;
      const kind = kindFor(status, code, message);
      return new AppError({
        kind,
        status,
        code,
        // The backend's messages are written for users, except for generic 5xx and 429.
        message: FRIENDLY_MESSAGES[kind] && kind !== "unauthorized" ? FRIENDLY_MESSAGES[kind]! : message,
        fieldErrors: toFieldErrors(fields),
        details,
      });
    }

    // A response without our error shape (e.g. a proxy's HTML error page).
    const kind = status >= 500 ? "server" : kindFor(status, "INTERNAL_SERVER_ERROR", "");
    return new AppError({ kind, status, message: FRIENDLY_MESSAGES[kind] ?? FRIENDLY_MESSAGES.server! });
  }

  return new AppError({ kind: "server", message: FRIENDLY_MESSAGES.server! });
}

/** True for errors the user may fix by retrying (network blips, 5xx, rate limits). */
export function isRetryable(error: AppError): boolean {
  return error.kind === "network" || error.kind === "server" || error.kind === "rate_limited";
}
