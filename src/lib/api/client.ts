import axios, { type AxiosRequestConfig } from "axios";
import { env } from "@/config/env";
import { emitSessionEvent } from "@/lib/auth/sessionEvents";
import { toAppError } from "./errors";
import type { ApiEnvelope } from "./types";

/**
 * The single Axios instance for the PawHome API.
 *
 * - `withCredentials: true` makes the browser send (and accept) the HTTP-only
 *   `ph_session` cookie. JavaScript can't read that cookie, and we never store a
 *   token anywhere else (no localStorage / sessionStorage).
 * - Every failure is converted to an `AppError` (see errors.ts).
 * - A 401 or a suspended-account 403 on a normal request announces that the session
 *   ended. Auth requests are excluded: a 401 from /auth/login means "wrong password",
 *   not "session expired", and the login form shows it itself.
 */
export const apiClient = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  timeout: 20_000,
  headers: { Accept: "application/json" },
});

/** Requests whose 401/403 must not end the session globally. */
function isAuthRequest(config: AxiosRequestConfig | undefined): boolean {
  const url = config?.url ?? "";
  return url.startsWith("/auth/");
}

// `skipSessionEvents` is our own config option. It is read here and never sent to the API
// (a custom header would be blocked by the backend's CORS rules). The start-up session check
// uses it: a 401 from GET /users/me there just means "not logged in", not "expired".
declare module "axios" {
  interface AxiosRequestConfig {
    skipSessionEvents?: boolean;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // A request we cancelled ourselves (e.g. the screen closed) is not a failure:
    // pass it through untouched so callers can recognise and ignore it.
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }
    const appError = toAppError(error);
    const config = axios.isAxiosError(error) ? error.config : undefined;
    const skip = isAuthRequest(config) || Boolean(config?.skipSessionEvents);

    if (!skip && appError.kind === "unauthorized") {
      emitSessionEvent("expired");
    }
    if (!skip && appError.kind === "suspended") {
      emitSessionEvent("suspended");
    }
    return Promise.reject(appError);
  },
);

// Small helpers that unwrap the `{ data }` envelope, so callers get the payload directly.

export async function apiGet<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.get<ApiEnvelope<T>>(url, config);
  return response.data.data;
}

export async function apiPost<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.post<ApiEnvelope<T>>(url, body, config);
  // 204 No Content has no body.
  return response.status === 204 ? (undefined as T) : response.data.data;
}

export async function apiPut<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.put<ApiEnvelope<T>>(url, body, config);
  return response.status === 204 ? (undefined as T) : response.data.data;
}

export async function apiPatch<T>(url: string, body?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.patch<ApiEnvelope<T>>(url, body, config);
  return response.status === 204 ? (undefined as T) : response.data.data;
}

export async function apiDelete<T = void>(url: string, config?: AxiosRequestConfig): Promise<T> {
  const response = await apiClient.delete<ApiEnvelope<T>>(url, config);
  return response.status === 204 ? (undefined as T) : response.data.data;
}
