import axios from "axios";
import { apiDelete, apiGet, apiPatch, apiPost } from "./client";
import type {
  ApplicationSummary,
  CurrentUser,
  Dashboard,
  IndianState,
  Paginated,
  UploadPurpose,
  UploadSignature,
} from "./types";

/** The logged-in user's own account. */

export type ProfileUpdate = {
  fullName?: string;
  location?: { state: IndianState; city: string };
  /** An empty string clears the bio. */
  bio?: string;
  /** An image uploaded with an "avatar" signature (see uploadImage). */
  photo?: { publicId: string };
};

export const usersApi = {
  /** PATCH /users/me: only fullName, location, bio and photo can change. */
  updateProfile: (input: ProfileUpdate) => apiPatch<CurrentUser>("/users/me", input),

  /** DELETE /users/me/photo: returns the updated user. */
  removePhoto: () => apiDelete<CurrentUser>("/users/me/photo"),

  /**
   * PATCH /users/me/password. The backend replaces the session cookie, so this device
   * stays logged in (other devices are logged out). A wrong current password is a 400
   * with a field error on "currentPassword", never a 401.
   */
  changePassword: (input: { currentPassword: string; newPassword: string }) =>
    apiPatch<void>("/users/me/password", input),

  /** GET /users/me/dashboard: "Your turn" and "Waiting on others". */
  dashboard: (signal?: AbortSignal) => apiGet<Dashboard>("/users/me/dashboard", { signal }),
};

/**
 * Uploads an image straight to Cloudinary (the file never passes through our backend):
 *
 *   1. POST /uploads/signature → permission to upload into this user's own folder.
 *   2. POST the file to Cloudinary with that signature.
 *   3. Return the Cloudinary publicId; the caller saves it on the profile or listing,
 *      and the backend then checks the file (owner folder, format, ≤ 2 MB).
 */
export async function uploadImage(
  file: File,
  purpose: UploadPurpose,
  onProgress?: (percent: number) => void,
): Promise<{ publicId: string; url: string }> {
  const signature = await apiPost<UploadSignature>("/uploads/signature", { purpose });

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signature.apiKey);
  form.append("timestamp", String(signature.timestamp));
  form.append("folder", signature.folder);
  form.append("allowed_formats", signature.allowedFormats);
  form.append("signature", signature.signature);

  // A plain axios call, not apiClient: Cloudinary must not receive our cookies.
  const response = await axios.post<{ public_id: string; secure_url: string }>(signature.uploadUrl, form, {
    timeout: 60_000,
    onUploadProgress: (event) => {
      if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return { publicId: response.data.public_id, url: response.data.secure_url };
}

/** Same limits as the backend: JPG, PNG or WebP, at most 2 MB. Returns a message, or null if fine. */
export function checkImageFile(file: File): string | null {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    return "Choose a JPG, PNG or WebP image.";
  }
  if (file.size > 2 * 1024 * 1024) {
    return "This image is larger than 2 MB. Choose a smaller one.";
  }
  return null;
}

/** GET /users/me/applications: only applications where this user is the applicant. */
export const myApplicationsApi = {
  list: (params: { group?: "active" | "past"; page?: number; limit?: number }, signal?: AbortSignal) =>
    apiGet<Paginated<ApplicationSummary>>("/users/me/applications", { params, signal }),
};
