/**
 * TypeScript shapes of the PawHome API (/api/v1).
 *
 * They mirror the backend DTOs (backend/src/modules/*\/*.dto.ts) and its OpenAPI
 * schemas (backend/src/modules/*\/*.openapi.ts). If the backend changes a response,
 * update the matching type here. Dates arrive as ISO strings.
 */

// ---------- Envelopes ----------

/** Every successful JSON response is `{ data: ... }`. */
export type ApiEnvelope<T> = { data: T };

export type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type Paginated<T> = {
  items: T[];
  pagination: Pagination;
};

export const API_ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "DUPLICATE_RESOURCE",
  "STATE_CHANGED",
  "CSRF_REJECTED",
  "UNSUPPORTED_MEDIA_TYPE",
  "PAYLOAD_TOO_LARGE",
  "RATE_LIMIT_EXCEEDED",
  "SERVICE_UNAVAILABLE",
  "INTERNAL_SERVER_ERROR",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

/** `path` looks like "body.phone" or "body.location.city". */
export type ApiFieldError = { path: string; message: string };

/** Every error response is `{ error: ... }`. */
export type ApiErrorBody = {
  error: {
    code: ApiErrorCode;
    message: string;
    /** Only on VALIDATION_ERROR. */
    fields?: ApiFieldError[];
    /** Only on STATE_CHANGED: the fresh resource. */
    details?: unknown;
  };
};

// ---------- Shared enums (backend cat.model.ts, commonSchemas.ts) ----------

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;
export type IndianState = (typeof INDIAN_STATES)[number];

export const AGE_CATEGORIES = ["kitten", "adult", "senior", "unknown"] as const;
export type AgeCategory = (typeof AGE_CATEGORIES)[number];

export const GENDERS = ["male", "female", "unknown"] as const;
export type Gender = (typeof GENDERS)[number];

export const PERSONALITIES = [
  "friendly",
  "playful",
  "calm",
  "independent",
  "shy",
  "good_with_children",
  "good_with_pets",
] as const;
export type Personality = (typeof PERSONALITIES)[number];

export const VACCINATION_STATUSES = ["vaccinated", "partial", "not_vaccinated", "unknown"] as const;
export type VaccinationStatus = (typeof VACCINATION_STATUSES)[number];

export const NEUTERED_STATUSES = ["yes", "no", "unknown"] as const;
export type NeuteredStatus = (typeof NEUTERED_STATUSES)[number];

export const CAT_STATUSES = ["available", "reserved", "adopted"] as const;
export type CatStatus = (typeof CAT_STATUSES)[number];

export const CAT_SORTS = ["newest", "oldest", "urgent"] as const;
export type CatSort = (typeof CAT_SORTS)[number];

// ---------- Shared pieces ----------

export type Image = { url: string; publicId: string };
export type PhotoUrl = { url: string };
export type PublicLocation = { city: string; state: IndianState };

// ---------- Users ----------

/** GET /users/me, and the response of register, login and PATCH /users/me. */
export type CurrentUser = {
  id: string;
  fullName: string;
  /** First name + last initial, e.g. "Ananya K." */
  displayName: string;
  /** E.164, e.g. +919876543210. Never shown publicly. */
  phone: string;
  location: { city: string; state: IndianState; country: string };
  bio: string | null;
  photo: Image | null;
  memberSince: string;
};

/** A cat owner as anyone may see them (cat details). */
export type PublicUser = {
  displayName: string;
  photo: PhotoUrl | null;
  location: PublicLocation;
  memberSince: string;
  completedRehomings: number;
  bio: string | null;
};

// ---------- Cats ----------

export type CatAge = { years: number | null; months: number | null };
export type Urgency = { reason: string; expiresAt: string };

/** Search results and lists. */
export type CatCard = {
  id: string;
  name: string | null;
  age: CatAge | null;
  ageCategory: AgeCategory;
  breed: string;
  gender: Gender;
  photos: Image[];
  location: PublicLocation;
  personality: Personality[];
  status: CatStatus;
  urgencyActive: boolean;
  /** Only while urgency is active; otherwise null. */
  urgency: Urgency | null;
  isRecentlyListed: boolean;
  listedAt: string;
};

export type CatHealth = {
  vaccination: VaccinationStatus;
  neutered: NeuteredStatus;
  medicalNotes: string | null;
};

type CatFullFields = {
  description: string;
  health: CatHealth;
  specialCare: string | null;
  rehomingReason: string | null;
};

export type OwnerListingActions = { edit: boolean; delete: boolean; reopen: boolean };

export type HappyTailOwnerView = {
  story: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
};

/** Fields only the owner receives. */
export type OwnerOnlyCatFields = {
  /** Urgency as the owner set it, even after it expired. */
  urgencySettings: Urgency | null;
  adoptedAt: string | null;
  happyTail: HappyTailOwnerView | null;
  canShareHappyTail: boolean;
  /** Reserved, but the accepted arrangement was cancelled: reopen or remove. */
  needsDecision: boolean;
  allowedActions: OwnerListingActions;
};

/** GET /users/me/cats items, and the response of POST/PATCH /cats and reopen. */
export type OwnerCat = CatCard &
  CatFullFields &
  OwnerOnlyCatFields & {
    /** Only in GET /users/me/cats. */
    pendingApplications?: number;
  };

/** GET /cats/:id. The owner-only fields are present only when `isOwner` is true. */
export type CatDetail = CatCard &
  CatFullFields &
  Partial<OwnerOnlyCatFields> & {
    owner: PublicUser;
    isOwner: boolean;
    /** The viewer's own pending or accepted application for this cat. */
    activeApplicationId: string | null;
    isSaved: boolean;
  };

/** Query for GET /cats. */
export type CatSearchQuery = {
  page?: number;
  limit?: number;
  q?: string;
  state?: IndianState;
  city?: string;
  breed?: string;
  gender?: Gender;
  ageCategory?: AgeCategory;
  urgent?: boolean;
  includeReserved?: boolean;
  sort?: CatSort;
};

// ---------- Applications ----------

export const APPLICATION_STATUSES = ["pending", "accepted", "rejected", "cancelled", "completed"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export type ViewerRole = "owner" | "applicant";
export type NextActor = "owner" | "applicant" | null;
/** What the next step is about: review (pending), handover, receipt. */
export type ApplicationStage = "review" | "handover" | "receipt" | null;
export type RejectionReason = "owner_decision" | "another_accepted" | "listing_removed";

/** The source of truth for which action buttons to render. */
export type ApplicationAllowedActions = {
  accept: boolean;
  reject: boolean;
  withdraw: boolean;
  cancel: boolean;
  confirmHandover: boolean;
  confirmReceipt: boolean;
};

export type ApplicationCatSummary = {
  id: string;
  name: string | null;
  breed: string;
  photo: PhotoUrl | null;
  location: PublicLocation;
  status: CatStatus;
  isDeleted: boolean;
};

/** What the owner sees about the applicant. */
export type ApplicantCounterpart = {
  role: "applicant";
  fullName: string;
  displayName: string;
  photo: PhotoUrl | null;
  location: PublicLocation;
  memberSince: string;
  /** Only while the application is pending or accepted. */
  contactPhone: string | null;
};

/** What the applicant sees about the owner (never a phone number). */
export type OwnerCounterpart = {
  role: "owner";
  displayName: string;
  photo: PhotoUrl | null;
  location: PublicLocation;
  memberSince: string;
};

export type Cancellation = {
  by: "owner" | "applicant";
  from: "pending" | "accepted";
  at: string | null;
  /** Ready-made wording, e.g. "Withdrawn by you" or "Cancelled by Ananya K." */
  label: string;
};

export type TimelineEventType =
  | "applied"
  | "accepted"
  | "rejected"
  | "withdrawn"
  | "cancelled"
  | "handover_confirmed"
  | "receipt_confirmed"
  | "completed";

export type TimelineEvent = { type: TimelineEventType; at: string };

/** Lists and dashboard items. */
export type ApplicationSummary = {
  id: string;
  viewerRole: ViewerRole;
  status: ApplicationStatus;
  stage: ApplicationStage;
  nextActor: NextActor;
  allowedActions: ApplicationAllowedActions;
  cat: ApplicationCatSummary;
  counterpart: ApplicantCounterpart | OwnerCounterpart;
  rejectionReason: RejectionReason | null;
  cancellation: Cancellation | null;
  handover: { ownerConfirmedAt: string | null; applicantConfirmedAt: string | null };
  createdAt: string;
  decidedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
};

export type ApplicationAnswers = {
  motivation: string;
  experience: string;
  homeEnvironment: string;
  existingPets: string | null;
  longTermPlan: string;
  message: string | null;
};

/** GET /applications/:id and every lifecycle action's response. */
export type ApplicationDetail = ApplicationSummary & {
  answers: ApplicationAnswers;
  /** Only for the applicant: the number they shared. */
  contactPhone?: string;
  phoneConsentAt: string;
  timeline: TimelineEvent[];
};

/** POST /cats/:id/applications body. */
export type ApplyInput = {
  answers: {
    motivation: string;
    experience: string;
    homeEnvironment: string;
    existingPets?: string;
    longTermPlan: string;
    message?: string;
  };
  phoneConsent: true;
};

export type ApplicationGroup = "active" | "past";

// ---------- Dashboard ----------

export type DashboardItem =
  | { type: "application"; application: ApplicationSummary }
  | { type: "listing_decision"; label: string; cat: OwnerCat };

/** GET /users/me/dashboard */
export type Dashboard = {
  yourTurn: DashboardItem[];
  waiting: DashboardItem[];
};

// ---------- Favourites ----------

export type FavouriteAvailability = "available" | "reserved" | "adopted" | "removed";

export type FavouriteItem = {
  catId: string;
  savedAt: string;
  availability: FavouriteAvailability;
  cat: {
    name: string | null;
    breed: string;
    gender: Gender;
    ageCategory: AgeCategory;
    age: CatAge | null;
    photo: PhotoUrl | null;
    location: PublicLocation;
    urgencyActive: boolean;
    /** "YYYY-MM" while the cat shows as adopted, otherwise null. Never a removal date. */
    adoptionMonth: string | null;
  } | null;
};

// ---------- Happy Tails ----------

/** GET /happy-tails items. Nothing about the owner or adopter. */
export type HappyTail = {
  id: string;
  catName: string | null;
  photos: PhotoUrl[];
  city: string;
  /** "YYYY-MM" */
  adoptionMonth: string | null;
  story: string;
};

/** PUT /cats/:id/happy-tail body. */
export type PublishHappyTailInput = { story: string; consent: true };

// ---------- Stats ----------

/** Each value is null below 10; show the strip only when all three are numbers. */
export type PlatformStats = {
  catsAdopted: number | null;
  catsAvailable: number | null;
  activeMembers: number | null;
};

// ---------- Uploads ----------

export type UploadPurpose = "cat" | "avatar";

/** POST /uploads/signature: everything the browser needs to upload to Cloudinary. */
export type UploadSignature = {
  uploadUrl: string;
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
  maxFileSizeBytes: number;
};
