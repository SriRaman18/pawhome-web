import type { StatusToneName } from "@/theme/tokens";
import type { ApplicationStatus, CatStatus } from "./api/types";

/**
 * Status wording and colour tone, in one place so every screen says the same thing.
 * Tones follow the design system: available = sage, reserved = amber,
 * adopted = plum, urgent = brick.
 */

export const CAT_STATUS_DISPLAY: Record<CatStatus, { label: string; tone: StatusToneName }> = {
  available: { label: "Available", tone: "success" },
  reserved: { label: "Reserved", tone: "warning" },
  adopted: { label: "Adopted", tone: "adopted" },
};

export const URGENT_DISPLAY = { label: "Urgent", tone: "urgent" as StatusToneName };

/**
 * Base wording for application statuses. Cancelled applications show the backend's
 * `cancellation.label` instead ("Withdrawn by you", "Cancelled by Ananya K.").
 */
export const APPLICATION_STATUS_DISPLAY: Record<ApplicationStatus, { label: string; tone: StatusToneName }> = {
  pending: { label: "Pending", tone: "warning" },
  accepted: { label: "Accepted", tone: "success" },
  completed: { label: "Adopted", tone: "adopted" },
  rejected: { label: "Not selected", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};
