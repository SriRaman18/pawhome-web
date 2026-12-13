import type { ApplicationAction } from "@/lib/api/applications";
import type {
  ApplicantCounterpart,
  ApplicationAllowedActions,
  ApplicationSummary,
  TimelineEvent,
} from "@/lib/api/types";
import { catName, formatLongDate, formatMemberSince, formatShortDate, placeLabel } from "@/lib/format";
import type { StatusToneName } from "@/theme/tokens";

/**
 * How an application is described on screen, for the owner and for the applicant.
 *
 * Everything here is worked out from the application the backend sent (status, stage,
 * dates, allowedActions); nothing is guessed. Kept apart from the components so the
 * wording of every state can be read in one place.
 */

// ---------- Names ----------

export function applicantName(application: ApplicationSummary): string {
  // The owner sees the applicant's full name; the applicant never sees the owner's.
  return application.counterpart.role === "applicant"
    ? (application.counterpart as ApplicantCounterpart).fullName
    : application.counterpart.displayName;
}

/** The other person, as this viewer may name them. */
export function otherPartyName(application: ApplicationSummary): string {
  return application.viewerRole === "owner" ? applicantName(application) : application.counterpart.displayName;
}

export function isActive(application: ApplicationSummary): boolean {
  return application.status === "pending" || application.status === "accepted";
}

// ---------- Status chip ----------

export function statusChip(application: ApplicationSummary): { label: string; tone: StatusToneName } {
  const owner = application.viewerRole === "owner";
  switch (application.status) {
    case "pending":
      return { label: "Pending", tone: "info" };
    case "accepted":
      return application.handover.ownerConfirmedAt
        ? { label: "Awaiting receipt", tone: "warning" }
        : { label: owner ? "Accepted · Cat reserved" : "Accepted", tone: "success" };
    case "completed":
      return { label: owner ? "Completed" : "Adopted", tone: "adopted" };
    case "rejected":
      if (application.rejectionReason === "listing_removed") return { label: "Listing removed", tone: "neutral" };
      return { label: owner && application.rejectionReason === "owner_decision" ? "Rejected" : "Not selected", tone: "neutral" };
    case "cancelled":
      return { label: application.cancellation?.from === "pending" ? "Withdrawn" : "Cancelled", tone: "neutral" };
  }
}

// ---------- Title and the line under it ----------

export function cardTitle(application: ApplicationSummary): string {
  const cat = catName(application.cat.name);
  if (application.viewerRole === "owner") {
    const person = applicantName(application);
    if (application.status === "pending") return `${person} · Applying for ${cat}`;
    if (application.status === "accepted") return `${person} · Accepted for ${cat}`;
    return `${person} · ${cat}`;
  }
  switch (application.status) {
    case "pending":
      return `${cat} · ${placeLabel(application.cat.location)}`;
    case "accepted":
      return application.handover.ownerConfirmedAt
        ? `${cat} · Handover confirmed by owner`
        : `${cat} · Accepted by ${application.counterpart.displayName}`;
    case "completed":
      return `${cat} · Adopted`;
    default:
      return `${cat} · ${statusChip(application).label}`;
  }
}

function endedAt(application: ApplicationSummary): string | null {
  return application.cancellation?.at ?? application.decidedAt ?? application.updatedAt;
}

/** The muted line under the title. (The owner's phone line is drawn separately.) */
export function cardMeta(application: ApplicationSummary): string {
  const owner = application.viewerRole === "owner";
  const place = placeLabel(application.counterpart.location);
  const ended = endedAt(application);

  switch (application.status) {
    case "pending":
      return owner
        ? `${place} · Submitted ${formatLongDate(application.createdAt)}`
        : "Pending review by caregiver · You may withdraw before acceptance.";
    case "accepted":
      if (owner) return place;
      return application.handover.ownerConfirmedAt
        ? `${placeLabel(application.cat.location)} · Cancellation is locked after handover confirmation.`
        : `${application.counterpart.displayName} will contact you to arrange the handover. You can cancel until it is confirmed.`;
    case "completed":
      return owner
        ? `Adoption completed ${application.completedAt ? formatMemberSince(application.completedAt) : ""} · Applicant phone number hidden after completion.`
        : `Adoption completed ${application.completedAt ? formatLongDate(application.completedAt) : ""}. Welcome home, ${catName(application.cat.name)}!`;
    case "rejected": {
      const reason =
        application.rejectionReason === "another_accepted"
          ? "Another application was accepted"
          : application.rejectionReason === "listing_removed"
            ? "The listing was removed"
            : owner
              ? "You declined this application"
              : "The caregiver chose not to go ahead";
      return `${reason} · Ended ${ended ? formatLongDate(ended) : ""}${owner ? " · Applicant phone number is hidden." : ""}`;
    }
    case "cancelled":
      return `${application.cancellation?.label ?? "Cancelled"} · ${ended ? formatLongDate(ended) : ""}${owner ? " · Applicant phone number is hidden." : ""}`;
  }
}

// ---------- Progress tracker ----------

export type TrackerStep = {
  label: string;
  state: "done" | "active" | "upcoming" | "ended";
  /** Date for done/ended steps, or a short "who's next" note for the active one. */
  note: string | null;
};

const day = (iso: string | null | undefined) => (iso ? formatShortDate(iso) : null);

/**
 * Applied → Owner review/Accepted → Handover → Receipt → Adopted.
 * An application that ended stops where it ended (no greyed-out future steps).
 */
export function trackerSteps(application: ApplicationSummary): TrackerStep[] {
  const { status, handover, cancellation } = application;
  const applied: TrackerStep = { label: "Applied", state: "done", note: day(application.createdAt) };
  const upcoming = (label: string): TrackerStep => ({ label, state: "upcoming", note: null });

  if (status === "pending") {
    return [
      applied,
      { label: "Owner review", state: "active", note: "In progress" },
      upcoming("Handover"),
      upcoming("Receipt"),
      upcoming("Adopted"),
    ];
  }
  if (status === "rejected") {
    return [applied, { label: "Not accepted", state: "ended", note: day(application.decidedAt) }];
  }
  if (status === "cancelled" && cancellation?.from === "pending") {
    return [applied, { label: "Withdrawn", state: "ended", note: day(cancellation.at) }];
  }

  const accepted: TrackerStep = { label: "Accepted", state: "done", note: day(application.decidedAt) };
  if (status === "cancelled") {
    return [applied, accepted, { label: "Cancelled", state: "ended", note: day(cancellation?.at) }];
  }
  if (status === "accepted" && !handover.ownerConfirmedAt) {
    return [
      applied,
      accepted,
      { label: "Handover", state: "active", note: "Owner to confirm" },
      upcoming("Receipt"),
      upcoming("Adopted"),
    ];
  }
  const handed: TrackerStep = { label: "Handover", state: "done", note: day(handover.ownerConfirmedAt) };
  if (status === "accepted") {
    return [applied, accepted, handed, { label: "Receipt", state: "active", note: "Applicant to confirm" }, upcoming("Adopted")];
  }
  return [
    applied,
    accepted,
    handed,
    { label: "Receipt", state: "done", note: day(handover.applicantConfirmedAt) },
    { label: "Adopted", state: "done", note: day(application.completedAt) },
  ];
}

// ---------- Banner for active arrangements ----------

export function arrangementBanner(
  application: ApplicationSummary,
): { severity: "warning" | "info"; title: string; text: string } | null {
  if (application.status !== "accepted") return null;
  const cat = catName(application.cat.name);
  const other = otherPartyName(application);
  const owner = application.viewerRole === "owner";

  if (!application.handover.ownerConfirmedAt) {
    return owner
      ? {
          severity: "warning",
          title: `${cat} is reserved for ${other}`,
          text: "Confirm handover once you meet, or cancel the arrangement if plans change.",
        }
      : {
          severity: "info",
          title: `${cat} is reserved for you`,
          text: `${other} has your phone number and will contact you to arrange the handover.`,
        };
  }
  return owner
    ? {
        severity: "warning",
        title: "Awaiting applicant confirmation",
        text: `${cat} stays reserved until ${other} confirms receipt of the handover.`,
      }
    : {
        severity: "warning",
        title: `Did you receive ${cat}?`,
        text: `${other} confirmed the handover. Confirm receipt to complete the adoption.`,
      };
}

// ---------- Timeline ----------

export function timelineText(event: TimelineEvent, application: ApplicationSummary): string {
  const owner = application.viewerRole === "owner";
  const other = otherPartyName(application);
  const cat = catName(application.cat.name);
  switch (event.type) {
    case "applied":
      return owner ? `${other} applied for ${cat}` : `You applied for ${cat}`;
    case "accepted":
      return owner ? `You accepted ${other}'s application` : `${other} accepted your application`;
    case "rejected":
      return owner ? "The application was not accepted" : "Your application was not accepted";
    case "handover_confirmed":
      return owner ? "You confirmed the handover" : `${other} confirmed the handover`;
    case "receipt_confirmed":
      return owner ? `${other} confirmed receiving ${cat}` : `You confirmed receiving ${cat}`;
    case "completed":
      return "Adoption completed";
    case "withdrawn":
      return owner ? `${other} withdrew the application` : "You withdrew your application";
    case "cancelled":
      return application.cancellation?.label ?? "The arrangement was cancelled";
  }
}

const dateTime = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** "5 Dec 2026 · 11:20 am" */
export function formatEventTime(iso: string): string {
  const parts = dateTime.formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")} · ${get("hour")}:${get("minute")} ${get("dayPeriod")}`.trim();
}

// ---------- Actions ----------

export type ActionSpec = {
  action: ApplicationAction;
  label: string;
  variant: "primary" | "danger";
  dialog: { title: string; body: string; confirm: string; cancel: string; destructive: boolean };
  success: string;
};

/** The buttons to show, in order, for exactly the actions the backend allows. */
export function actionsFor(application: ApplicationSummary): ActionSpec[] {
  const allowed: ApplicationAllowedActions = application.allowedActions;
  const cat = catName(application.cat.name);
  const other = otherPartyName(application);
  const specs: ActionSpec[] = [];

  if (allowed.reject) {
    specs.push({
      action: "reject",
      label: "Reject",
      variant: "danger",
      dialog: {
        title: `Reject ${other}'s application?`,
        body: `${other} will see that the application was not accepted, and their phone number will be hidden from you. This can't be undone.`,
        confirm: "Reject application",
        cancel: "Keep reviewing",
        destructive: true,
      },
      success: `${other}'s application was rejected`,
    });
  }
  if (allowed.withdraw) {
    specs.push({
      action: "withdraw",
      label: "Withdraw application",
      variant: "danger",
      dialog: {
        title: "Withdraw your application?",
        body: `The caregiver will see that you withdrew, and your phone number will be hidden from them. You can apply for ${cat} again later if it is still available.`,
        confirm: "Withdraw application",
        cancel: "Keep application",
        destructive: true,
      },
      success: "Your application was withdrawn",
    });
  }
  if (allowed.cancel) {
    const owner = application.viewerRole === "owner";
    specs.push({
      action: "cancel",
      label: "Cancel arrangement",
      variant: "danger",
      dialog: {
        title: "Cancel this arrangement?",
        body: owner
          ? `${other} will see that the adoption was cancelled. ${cat} stays reserved until you choose to reopen or remove the listing. This can't be undone.`
          : `${other} will see that you cancelled the adoption of ${cat}. This can't be undone.`,
        confirm: "Cancel arrangement",
        cancel: "Keep arrangement",
        destructive: true,
      },
      success: "The arrangement was cancelled",
    });
  }
  if (allowed.accept) {
    specs.push({
      action: "accept",
      label: "Accept application",
      variant: "primary",
      dialog: {
        title: `Accept ${other}'s application?`,
        body: `${cat} will be reserved for ${other}, and any other pending applications for ${cat} will be declined automatically. Call ${other} to arrange the handover.`,
        confirm: "Accept application",
        cancel: "Not yet",
        destructive: false,
      },
      success: `Application accepted. ${cat} is now reserved for ${other}.`,
    });
  }
  if (allowed.confirmHandover) {
    specs.push({
      action: "confirm-handover",
      label: "Confirm handover",
      variant: "primary",
      dialog: {
        title: `Confirm handover to ${other}?`,
        body: `Confirm only once ${cat} is with ${other}. ${other} will then be asked to confirm receipt, and the arrangement can no longer be cancelled.`,
        confirm: "Confirm handover",
        cancel: "Not yet",
        destructive: false,
      },
      success: `Handover confirmed. Waiting for ${other} to confirm receipt.`,
    });
  }
  if (allowed.confirmReceipt) {
    specs.push({
      action: "confirm-receipt",
      label: "Confirm receipt",
      variant: "primary",
      dialog: {
        title: `Confirm you received ${cat}?`,
        body: `This completes the adoption. ${cat}'s listing becomes adopted and read-only, and phone numbers are hidden.`,
        confirm: "Confirm receipt",
        cancel: "Not yet",
        destructive: false,
      },
      success: `Adoption complete. Welcome home, ${cat}!`,
    });
  }
  return specs;
}
