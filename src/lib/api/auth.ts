import { apiGet, apiPost } from "./client";
import type { CurrentUser, IndianState } from "./types";

/** Authentication and session endpoints. The session itself lives in an HTTP-only cookie. */

export type RegisterInput = {
  fullName: string;
  phone: string;
  password: string;
  location: { state: IndianState; city: string };
};

export type LoginInput = { phone: string; password: string };

export const authApi = {
  register: (input: RegisterInput) => apiPost<CurrentUser>("/auth/register", input),
  login: (input: LoginInput) => apiPost<CurrentUser>("/auth/login", input),
  logout: () => apiPost<void>("/auth/logout"),

  /**
   * Who is logged in? Used once on start-up to restore the session.
   * A 401 here means "not logged in", so it must not trigger the "session expired" flow.
   */
  getSessionUser: () => apiGet<CurrentUser>("/users/me", { skipSessionEvents: true }),
};
