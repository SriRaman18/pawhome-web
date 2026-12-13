import type { ApplicantCounterpart, DashboardItem } from "@/lib/api/types";
import { catName, formatRelative } from "@/lib/format";
import { listingLinks } from "@/lib/listings";

/**
 * Turns a GET /users/me/dashboard item into the words and link of one dashboard card.
 *
 * The backend decides WHICH list an item is in ("Your turn" or "Waiting on others") from
 * the application's `nextActor`; this file only decides how to describe it. Keeping the
 * wording here (not in the component) makes the rules easy to read and test.
 */

export type DashboardCard = {
  key: string;
  /** Small line above the title, e.g. "Your listing · Miso". */
  overline: string;
  /** Urgent colour for listings that need a decision. */
  urgent: boolean;
  title: string;
  meta: string;
  /** Button label on "Your turn" cards ("Review", "Confirm", "Decide"). */
  actionLabel: string;
  href: string;
  photoUrl: string | null;
  photoAlt: string;
};

export function describeDashboardItem(item: DashboardItem, now: number): DashboardCard {
  if (item.type === "listing_decision") {
    const name = catName(item.cat.name);
    return {
      key: `listing-${item.cat.id}`,
      overline: `${item.label} · ${name}`,
      urgent: true,
      title: "Reopen or remove cancelled listing",
      meta: `Accepted arrangement cancelled · ${name} stays reserved until you decide`,
      actionLabel: "Decide",
      href: listingLinks.inList(item.cat.id),
      photoUrl: item.cat.photos[0]?.url ?? null,
      photoAlt: name,
    };
  }

  const application = item.application;
  const name = catName(application.cat.name);
  const ago = (iso: string | null) => (iso ? formatRelative(iso, now) : "recently");
  const base = {
    key: `application-${application.id}`,
    urgent: false,
    href: `/applications/${encodeURIComponent(application.id)}`,
    photoUrl: application.cat.photo?.url ?? null,
    photoAlt: name,
  };

  if (application.viewerRole === "owner") {
    // The owner sees the applicant's full name (never shown publicly).
    const applicant = (application.counterpart as ApplicantCounterpart).fullName;

    if (application.status === "pending") {
      return {
        ...base,
        overline: `Your listing · ${name}`,
        title: `Review ${applicant}'s application`,
        meta: `Applied ${ago(application.createdAt)}`,
        actionLabel: "Review",
      };
    }
    if (application.stage === "handover") {
      return {
        ...base,
        overline: `Your listing · ${name}`,
        title: `Confirm handover to ${applicant}`,
        meta: `Accepted ${ago(application.decidedAt)} · ${name} is reserved`,
        actionLabel: "Confirm",
      };
    }
    // Receipt: the owner has confirmed the handover; the applicant must confirm receipt.
    return {
      ...base,
      overline: `Handover · ${name}`,
      title: `Waiting for ${applicant} to confirm receipt`,
      meta: `Handover confirmed ${ago(application.handover.ownerConfirmedAt)}`,
      actionLabel: "View",
    };
  }

  // The viewer applied for this cat. The owner appears by display name only.
  const owner = application.counterpart.displayName;
  const city = application.cat.location.city;

  if (application.status === "pending") {
    return {
      ...base,
      overline: `Application · ${name}`,
      title: "Waiting for owner review",
      meta: `Applied ${ago(application.createdAt)} · ${city}`,
      actionLabel: "View",
    };
  }
  if (application.stage === "handover") {
    return {
      ...base,
      overline: `Application · ${name}`,
      title: `Waiting for ${owner} to confirm handover`,
      meta: `Accepted ${ago(application.decidedAt)} · ${city}`,
      actionLabel: "View",
    };
  }
  return {
    ...base,
    overline: `Application · ${name}`,
    title: `Confirm you received ${name}`,
    meta: `${owner} confirmed the handover ${ago(application.handover.ownerConfirmedAt)}`,
    actionLabel: "Confirm",
  };
}
