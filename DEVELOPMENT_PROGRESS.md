# PawHome Frontend: Development Progress

## Phase overview

| Phase | Scope                                                       | Status      |
| ----- | ----------------------------------------------------------- | ----------- |
| 1     | Foundation                                                  | ✅ Complete |
| 2     | Public discovery (Home, Explore, Cat Details, Similar Cats) | ✅ Built, awaiting review |
| 3     | Authentication, profile and dashboard                       | ✅ Built, awaiting review |
| 4     | Listings                                                    | ✅ Built, awaiting review |
| 5     | Applications                                                | ✅ Built, awaiting review |
| 6     | Adoption completion and Happy Tails management              | ✅ Built, awaiting review |
| 7     | Saved Cats, Happy Tails pages, Adoption Guide, statistics   | ✅ Built, awaiting review |
| 8     | Quality and testing                                         | ✅ Built, awaiting review |

## Decisions confirmed by the product owner (2026-12-12)

- **Happy Tails Details page dropped.** The backend has no single-story endpoint, so `/happy-tails` shows the full story inside the list (expand or dialog). No `/happy-tails/[catId]` route.
- **Owner listing view: backend changed.** `GET /cats/:id` now also returns `urgencySettings`, `adoptedAt`, `happyTail` and `canShareHappyTail` when `isOwner` is true (see backend `DEVELOPMENT_PROGRESS.md`). Listing Manager, Edit Listing and Happy Tails management use it.
- **Suspended accounts keep the plain 403.** The frontend recognises them by the exact message `"This account has been suspended"` (`SUSPENDED_ACCOUNT_MESSAGE` in `src/lib/api/errors.ts`). If the backend wording changes, update that constant.
- **No Happy Tails item on the dashboard.** The dashboard shows only what `GET /users/me/dashboard` returns.
- **No TanStack Query.** Session state lives in a React Context (`AuthProvider`); screen data uses small hooks (`useApiResource`, `useAsyncAction`).
- **Folder renamed** from `frondend` to `frontend`.

## Following the backend where the spec differs

- Image limit is **2 MB** for every image (the spec said 5 MB for profile photos).
- Publishing a Happy Tail needs a `consent: true` checkbox; there are no drafts (saving publishes, Unpublish keeps the story).
- Adopted cats return 404 to the public: visitors see "no longer available"; only the owner and adopter see the adopted state.
- Form limits come from the backend Zod schemas (e.g. description 50–2000, application answers 50/20/50/50 minimum, urgency reason 10–300, bio ≤ 280).
- Adoption Record and Application Details are one screen: `/applications/[applicationId]`.

## Design system v1.0 applied (2026-12-12)

Source: `pawhome_design_system.md` (Google Stitch).

### Implemented

- `src/theme/tokens.ts`: the raw tokens (colours, status tones, fonts, 4-pt spacing, radii, sizes, shadows, motion, photo ratio 4:3.4). Change design values here only.
- `src/theme/theme.ts`: tokens mapped onto MUI. Type scale: display-lg → h1, headline-lg → h2, headline-md → h3, headline-sm → h4, title-lg → h5, title-md → h6, label-lg → button/subtitle2, body-md → body1, body-sm → body2, label-sm → caption, overline; custom variants `bodyLarge`, `labelMedium`, `quote` (Newsreader italic, Happy Tails only), `mono`. Mobile sizes below 900px.
- Shapes: inputs 12px / 48px tall, cards 20px, buttons and chips pill. Buttons ≥ 40px tall (touch targets). Top bar 72px (64px mobile). Page margin 24px.
- Fonts via `next/font`: Manrope (headings), Inter (body), Newsreader Italic (quotes), Spline Sans Mono.
- Motion 120ms state changes, 220ms entrances, 150ms exits; `prefers-reduced-motion` honoured globally.
- Alerts use the status containers. New `StatusChip` + `src/lib/status.ts` (cat: Available sage, Reserved amber, Adopted plum, Urgent brick).
- Navigation: primary links (Explore cats, Happy Tails, Adoption guide) are identical for guests and signed-in users; the logo is Home. Labels in sentence case.

### Choices made where the design system is silent (to confirm with screen designs)

- Shadow values (the document names two warm shadows without values).
- `headline-md` mobile size: 24/32.
- Application status tones: Pending amber, Accepted sage, Completed plum ("Adopted"), Rejected ("Not selected") and Cancelled neutral.
- Dark palette documented but not enabled (no dark mode in the product spec).

## Brand assets added (2026-12-12)

- Files renamed to clean URLs and moved: `public/brand/logo.svg`, `logo-mark.svg`, `icon-512.png`; `public/images/hero.jpg`; design sample photos `public/images/cat-*.jpg` and `avatar-*.jpg`.
- Favicon: `src/app/icon.png` and `src/app/apple-icon.png` (Next.js file convention; the default `favicon.ico` was removed).
- `Logo` draws the paw mark inline (from `logo.svg`) and renders "PawHome" as real Manrope text, because an SVG loaded as `<img>` can't use web fonts.
- Home hero uses `hero.jpg` through `next/image` (`preload` + `fetchPriority="high"`): the 1.5 MB JPEG is served as a ~40 KB WebP at 1080px.
- Not yet used: the sample cat and avatar photos (see open question below). Missing: `og-image.png` (link previews).

### Open question

- The sample cat photos and the avatars (Clara, Hannah) look like Stitch mock-up content. Real cat cards must show real listings from the API, and showing invented people as adopters would break the privacy and "no fabricated content" rules. Their intended use is to be confirmed.

## Phase 1: Foundation (2026-12-12)

### Implemented

- **Next.js 16.5 App Router**, TypeScript (strict), ESLint, `src/` layout, `@/*` alias. Cache Components and Partial Prefetching kept on (create-next-app defaults).
- **MUI 9** with `AppRouterCacheProvider` (server-rendered styles), a theme with design tokens (`src/theme/theme.ts`): terracotta primary, teal secondary, warm background, Nunito headings and Inter body via `next/font`, rounded shapes, CSS variables. MUI buttons and links use Next.js `<Link>` automatically (`<Button href="/cats">`).
- **Axios client** (`src/lib/api/client.ts`): `withCredentials: true`, base URL from `NEXT_PUBLIC_API_URL`, `{ data }` envelope unwrapped by `apiGet/apiPost/...`.
- **Central error handling** (`src/lib/api/errors.ts`): every failure becomes an `AppError` with a `kind` (network, validation, unauthorized, suspended, forbidden, not_found, state_changed, duplicate, rate_limited, server), a user-safe message, `fieldErrors` keyed by form path (`body.location.city` → `location.city`) and `details` (fresh data on 409 `STATE_CHANGED`).
- **API types** (`src/lib/api/types.ts`) for every backend response and the shared enums (states, age categories, personalities, statuses...).
- **Session handling** (`src/lib/auth/AuthProvider.tsx`): `GET /users/me` on start-up → `authenticated` / `anonymous` / `error`. A 401 on any later request clears the user and redirects to `/login?next=<page>&reason=expired`; a suspended 403 clears the user and goes to `/account-suspended`. Nothing is stored in the browser.
- **Route guard** (`RequireAuth`) on the `(account)` route group (`/dashboard/*`, later `/profile/*`, `/applications/*`): loading → redirect to `/login?next=...` → or "Try again" if the API is unreachable.
- **Layouts**: sticky header (main links, Login/Register or Dashboard + account menu), mobile drawer with every destination, account sidebar (desktop), footer.
- **Shared states**: `LoadingState`, `CardGridSkeleton`, `ListSkeleton`, `EmptyState`, `ErrorState` (per error kind, with retry), `PageHeader`, `ConfirmDialog` (pending + error inside the dialog), `StatusPage`.
- **System screens**: 404 (`not-found.tsx`), route error (`error.tsx`), root failure (`global-error.tsx`), Account Suspended (`/account-suspended`). Session-expired is shown on the login page via `?reason=expired` (Phase 3). Access denied is the `forbidden` variant of `ErrorState`, shown in place.
- **Pages**: Home hero (Phase 2 adds the real sections), Dashboard shell with the user's name.

### Implementation decisions

- **Client-side data fetching.** The session is the backend's HTTP-only cookie on the API's domain. Calling the API from the browser keeps one simple model for every screen, matches the spec (Axios + `withCredentials`), and needs no token handling in Next.js.
- **No `proxy.ts` (formerly middleware) auth check.** It could only see the cookie when frontend and API share a domain, and it can't validate it anyway. The client guard is enough: the backend protects the data.
- **`skipSessionEvents` Axios option** instead of a custom header: the backend's CORS allows only `Content-Type`, so a custom header would make the browser block the request.
- **Auth requests are excluded** from the "session expired" redirect: a 401 from `/auth/login` means "wrong password".
- **Redirects after login are validated** (`safeReturnPath`): only same-site paths, never `//evil.example`, never back to `/login`.
- **`WithPathname`** wraps `usePathname` in `<Suspense>`, as Cache Components requires; the fallback renders the same navigation without highlighting.
- **`useApiResource(key, fetcher)`** cancels outdated requests (AbortController), so a slow old response never overwrites newer data; `reload()` and `setData()` support refreshing after mutations and after 409 `STATE_CHANGED`.

### Files created

- Config: `.env.example`, `.env.local` (git-ignored), `next.config.ts`, `.gitignore` (allows `.env.example`)
- `src/config/env.ts`, `src/config/navigation.ts`, `src/theme/theme.ts`
- `src/lib/api/{client,errors,types,auth}.ts`, `src/lib/auth/{AuthProvider.tsx,sessionEvents.ts}`, `src/lib/hooks/{useApiResource,useAsyncAction}.ts`, `src/lib/navigation.ts`
- `src/components/layout/{Header,MobileNav,AccountSidebar,Footer,Logo,UserAvatar,WithPathname}.tsx`
- `src/components/common/{LoadingState,EmptyState,ErrorState,PageHeader,ConfirmDialog,StatusPage}.tsx`
- `src/components/auth/RequireAuth.tsx`
- `src/app/{layout,providers,page,not-found,error,global-error}.tsx`, `src/app/account-suspended/page.tsx`, `src/app/(account)/layout.tsx`, `src/app/(account)/dashboard/{page,DashboardWelcome}.tsx`

### Verification

- `npx tsc --noEmit`: 0 errors. `npx eslint .`: 0 problems. `npm run build`: passes (`/`, `/dashboard`, `/account-suspended`, 404 prerendered).
- Built frontend + backend running together:
  - `/`, `/dashboard`, `/account-suspended` → 200; unknown URL → 404 page.
  - `/dashboard` HTML contains only "Checking your session" before auth: no private content.
  - `GET /users/me` from origin `http://localhost:3000` with no cookie → 401 with `Access-Control-Allow-Origin: http://localhost:3000` and `Allow-Credentials: true`.
  - CORS preflight for a JSON POST → 204, `Content-Type` allowed.
  - Body-less POST (`/auth/logout`) passes the backend's CSRF check (204).
- `toAppError` checked against the backend's real error shapes: 400 fields, 401 login, 403 suspended vs other 403, 409 STATE_CHANGED (details kept) and DUPLICATE_RESOURCE, 429, 500, a non-JSON 502 and no response: all mapped to the right kind and message.
- Not yet testable: the redirect from `/dashboard` to `/login` lands on a 404 until the Login page exists (Phase 3).

### Known issues

- None.

## Phase 2: Public discovery (2026-12-13)

Built against an empty database (Option B: no seed data). The Stitch screens for Home, Explore cats and Cat details were used as a reference for structure and look, adapted to the API.

### Implemented

- **Shared pieces**
  - `lib/format.ts`: display labels for every API code; age, place and date formatting.
  - `lib/api/cats.ts`, `favourites.ts`, `public.ts`: search, details, similar, favourites, own cats, Happy Tails, stats.
  - `NotifyProvider`: snackbar messages.
  - `SavedCatsProvider`: after login, loads saved and own cat ids once. Hearts are filled correctly, and own cats show no heart. Saving updates the screen at once and rolls back if the API refuses (404 → "no longer available", 403 → "can't save your own cat").
  - `StatusChip` (dot plus label) and `EmptyState` (sage paw circle) restyled to the design.
- **Cat cards** (`components/cats/`)
  - `CatCard`: the whole card is one link. The heart sits over the photo, outside the link (valid HTML). It shows the status chip, or "Urgent", and an urgent footer band "Needs a home by …".
  - Also `CatGrid`, `CatGridSkeleton`, `CatPhoto` (with a placeholder when there is no photo) and `CatGallery`.
- **Explore cats** (`/cats`)
  - Filters: search, state, city, sort, breed, gender, age, "Urgent only", "Include reserved".
  - All filters live in the URL and are validated; bad values are dropped. Text fields wait 400 ms (or Enter) before searching. Changing a filter resets to page 1. Page changes add a history entry.
  - Shows a results count and pagination.
  - Three empty states: no matches (with Clear all), nothing listed yet (with "List a cat"), and a page beyond the end.
- **Cat details** (`/cats/:catId`)
  - Urgent banner, gallery, About and personality, health and care tiles and notes, summary card, owner card (display name only), similar cats.
  - Actions come from the API fields:
    - Owner: "Manage listing" and a needsDecision notice.
    - Adopted: a read-only notice.
    - Reserved: a notice, or "View your application".
    - Available: "Apply" (guests go through login with a return path) or "View your application", plus Save.
  - The page reloads when the login state settles, so isOwner and isSaved match the viewer. An unknown or invalid id shows "This cat is no longer listed".
  - "Back to cats" returns to the last Explore search.
- **Home**
  - Hero with the stats row (shown only when all three numbers exist).
  - Urgent cats band, newest cats, "How adoption works", Happy Tails preview.
  - Each live section hides itself when it has nothing to show.
- **Header/Footer**: text nav links (active link in terracotta), "Create account". The footer has three link columns and the "Adoption-only platform · No payments" line.

### Deviations from the Stitch designs

- The owner card shows the **display name** ("Ananya K."), never the full name: a spec rule.
- Stats labels match what the API measures ("Cats currently listed", "Completed adoptions", "Active members").
- City and breed are **text fields**: the API matches them exactly (ignoring case) and has no list endpoint.
- No "preview" switchers or sample content. All sections use real API data.
- Home matches the Stitch layout exactly, so the extra "How adoption works" strip was removed (the spec's adoption-guide preview is the footer "Learn" links for now).
- Spacing, sizes and copy were re-matched to the Stitch HTML on 2026-12-13: 1280px page width, 64px hero, 48px section bands, 16px card padding, 7/5 details grid, pill filters, design pagination.
- The third hero stat is "Active members" (the API has no "cities connected" number).
- The caregiver card adds a small "Member since … · N cats rehomed" line (spec data the design leaves out).
- With "Urgent only" on, "Include reserved" is disabled: the API ignores it, because urgent cats are always available ones.
- The footer year is filled in by the browser: reading the clock during prerender isn't allowed with Cache Components.

### Verification

- `npx tsc --noEmit`, `npx eslint .`: clean. `npm run build`: clean. `/cats` is static; `/cats/[catId]` is partially prerendered.
- `next start`: `/`, `/cats`, `/cats?…&page=abc` and `/cats/<id>` return 200; an unknown URL returns 404. Home and Explore HTML contain the expected headings and titles.
- **Not verified with live data:** the backend could not connect to MongoDB Atlas because this machine's IP is not on the Atlas access list. Cards, details and empty states need a check once the database is reachable.

### Known issues

- Links to Phase 3–7 pages (`/login`, `/register`, `/cats/:id/apply`, `/dashboard/listings/...`, `/happy-tails`, `/adoption-guide`) give 404 until those phases are built.

## Phase 3: Authentication, profile and dashboard (2026-12-13)

Built from the Stitch designs "Sign in / Create account", "Profile & account settings" and "Dashboard".

### Implemented

- **Route groups.** `app/(site)` holds every page with the normal header and footer; `app/(auth)` holds `/login` and `/register` with a minimal header ("Back to explore") and no footer; `app/(site)/(account)` wraps signed-in pages in `RequireAuth`. Groups change layouts, not URLs.
- **Sign in / Create account** (`/login`, `/register`): one card with a "Sign in | Create account" switch, cat photo and text on the left (large screens). Labels above 48px inputs, field errors under each input, the server's message in an alert ("Incorrect phone number or password"). A duplicate phone (409) shows on the phone field. After success: `?next=` (checked to be an in-site path) or `/dashboard`. Signed-in visitors are sent on straight away. `?reason=expired` explains an ended session.
- **Profile** (`/profile`): photo upload/remove, full name (with "Shown publicly as {displayName}"), read-only phone, state, city, bio with a 280-character counter; "Save profile changes" is enabled only when something changed. Change password with current/new/confirm.
  - Photos go from the browser straight to Cloudinary with a one-time signature from `POST /uploads/signature`, then the returned `publicId` is saved with `PATCH /users/me`. The backend re-checks folder, format and size. Progress bar while uploading; type and 2 MB size checked before uploading.
  - Wrong current password → error under "Current password". 409 (changed from another device at the same time) → explained in an alert, form cleared, session re-checked; not retried.
- **Dashboard** (`/dashboard`): "Welcome back, {first name}", shortcut pills with counts (My listings, Applications, Favourites, Profile), then "Your turn" (terracotta edge, primary button) and "Waiting on others" (clock icon, "View"), each with a count badge, loading skeletons, an empty state and an error state with retry.
  - The backend puts each item in its list; `lib/dashboard.ts` only turns an item into words and a link (e.g. "Review Ananya Kumar's application", "Confirm you received Miso", "Reopen or remove cancelled listing").
  - Counts come from three `limit=1` requests reading `pagination.total`; if one fails, only that number is hidden.
- **Signed-in header**: "List a cat" outlined pill, "Dashboard" text link (terracotta when active), 36px avatar with initials on sage (ringed on `/profile`) opening the account menu with Log out.
- Shared pieces: `FormTextField` (React Hook Form + label-above style), `applyServerFieldErrors` (puts backend 400 field errors under the right inputs), `lib/validation/account.ts` (same rules as the backend), `AccountPage` (page width and spacing), `formatRelative`.

### Deviations from the Stitch designs

- Sign in and Create account are two URLs (`/login`, `/register`) styled as tabs, so links and the browser Back button work.
- The round PawHome logo is kept instead of the design's rounded square.
- Indian examples in placeholders ("98765 43210", "Chennai") and a state dropdown, since the backend only accepts Indian numbers and states.
- No account sidebar: the designs have none; the dashboard pills and the avatar menu lead to the account pages.
- Profile adds a short format hint under the photo and "Shown publicly as …" under the full name, because only the display name is public.

### Verification

- `npx next typegen`, `npx tsc --noEmit`, `npx eslint src`: clean. (`npm run build` not run, because it would overwrite `.next` under the running dev server.)
- Headless Chrome against `npm run dev` + backend: guest `/dashboard` → `/login?next=%2Fdashboard`; the tab switch is a client navigation; empty submit shows every field error; a wrong password shows "Incorrect phone number or password" from the API.
- **Not verified yet:** register, profile save, photo upload, password change and the dashboard with real data. Testing them creates a real account in the database, so the product owner should run them.

### Known issues

- The dashboard's pills and cards link to `/dashboard/listings`, `/dashboard/applications`, `/dashboard/favourites`, `/applications/:id` and `/dashboard/listings/new`, which arrive in Phases 4, 5 and 7 (404 until then).

## Phase 4: Listings (2026-12-13)

Built from the Stitch designs "My listings", "Create a cat listing" and "Dialogs, alerts & toasts".

### Implemented

- **My listings** (`/dashboard/listings`): status tabs with counts (All, Available, Reserved, Adopted) and one row per listing. Each row is styled by state:
  - Available: `View applications`, `Edit listing` and `Remove`, plus the pending application count.
  - Reserved with an active arrangement: read-only note and `Manage handover`.
  - Reserved after a cancelled arrangement (`needsDecision`): brick-red row with `Remove listing` / `Reopen listing`.
  - Adopted: cream, read-only row with `Manage Happy Tails story`.
  - Every page of `GET /users/me/cats` is loaded once and the tabs filter in the browser, so counts are exact and switching is instant.
  - Edit, remove and reopen buttons appear only when the listing's `allowedActions` allows them.
  - The dashboard's "Decide" opens this page scrolled to the listing.
- **Create a cat listing** (`/dashboard/listings/new`) and **Edit listing** (`/dashboard/listings/:id/edit`): the design's focused layout ("Back to my listings" + logo, no footer, 896px) and five section cards.
  - **Photos:** uploaded to Cloudinary as soon as they are chosen, with progress. 1–5 photos; the first is the cover. Reorder by dragging, or by focusing a photo's grip and using the arrow keys (announced to screen readers).
  - **Fields:** checked with the backend's rules (description 50–2000; urgency needs a 10–300 character reason and a date within 30 days; years 0–25, months 0–11).
  - **Defaults:** the state and city start from your profile.
  - **Editing:** sends empty optional fields as `null` so they are cleared. Urgency is sent only if you changed it, so its end time doesn't move. A still-running urgency is filled in; an ended one isn't.
  - **Read-only listings:** an adopted, or reserved and in progress, listing shows the design's "This listing is read-only" banner instead of the form.
- **Remove / Reopen** use the design's consequence dialog. Remove says how many pending applications will be declined.
- **409 STATE_CHANGED** (e.g. an application was accepted while you were editing): the fresh listing from the error replaces the row or locks the form, a toast explains, and nothing is retried. **404:** the row is dropped with an explanation.
- **Design-system pieces updated app-wide:**
  - Alerts: 20px corners, subtle border, title in label-md, blue-grey info wash.
  - `ConfirmDialog`: title with close button, pill buttons, red outlined confirm for irreversible actions.
  - Toasts: dark "ink" with a sage or brick icon.
  - The header's "List a cat" pill.
- Signed-in pages set `export const instant = false`: `RequireAuth` shows them only after the browser's session check, so Next's dev-only instant-navigation check can't validate them and would log an error on every visit.

### Deviations from the Stitch designs

- **Upload limits:** "JPG, PNG or WebP · max 2 MB" instead of "JPG or PNG · max 5 MB", because the backend accepts WebP and rejects files over 2 MB.
- **Indian locations:** state dropdown and Indian placeholders instead of US states.
- **Reserved row:** shows "Active accepted arrangement" without the applicant's name. The listings API doesn't include it, and fetching every cat's applications for one line isn't worth it. The name appears on the applications screen (Phase 5).
- **Adopted row:** says "No Happy Tails story yet" / "not published" when there is no published story.
- **No separate "Manage listing" page:** the designs have none, and every action lives on the row. The dashboard's "Decide" scrolls to the row.
- **Reopen confirmation:** asks for confirmation (not in the design) and says that earlier declined applications stay declined.
- **Edit form:** the submit button says "Save changes".

### Verification

- `npx tsc --noEmit`, `npx eslint src`: clean.
- Headless Chrome against `npm run dev` and the backend, with the product owner's test account:
  - Sign in → My listings.
  - Create a listing with a real photo: signature 200, Cloudinary 200, `POST /cats` 201, back on My listings with the new row.
  - Edit it: `PATCH` 200.
  - Open and cancel the remove dialog, then remove a duplicate test listing: `DELETE` 204, counts updated.
  - The dashboard loads, with no console errors after the `instant` fix.
- The test listing **"Biscuit Test"** (Indie, Chennai) is still on the test account. Remove it from My listings when you no longer need it.
- **Not exercised live:** Reopen (Pepper on the test account can be used for this), the 409 paths, and drag-reordering with a mouse. The keyboard reorder code shares the same move function.

### Known issues

- `View applications`, `Manage handover` (`/dashboard/listings/:id/applications`, Phase 5) and `Manage Happy Tails story` (`/dashboard/listings/:id/story`, Phase 6) show "page not found" until those phases.

## Phase 5: Applications (2026-12-13)

Covers applying, reviewing, accept/reject, withdraw/cancel, handover and receipt. Handover and receipt are included because the designs show them.

### Implemented

- **Apply to adopt** (`/cats/:catId/apply`): focused header, form with character counters, a cat summary sidebar showing only the caregiver's display name, and a phone-consent checkbox.
  - Blocked states: your own cat, already applied (links to My applications), and cat not available. A 409 while submitting locks the form.
  - On success it shows a toast and goes to the application's page.
- **Applications & adoption progress** (`/dashboard/applications`): a role switcher between Applications received (Owner) and My applications (Applicant, `?view=applicant`).
  - Order: "your turn" first, then other open applications, then ended ones.
  - Applications that ended early sit two per row below. Completed adoptions keep full width so all 5 tracker steps fit.
- **Per-listing applications** (`/dashboard/listings/:catId/applications`): the target of "View applications" and "Manage handover" on My listings.
- **Application page** (`/applications/:id`): the full card with answers and the full timeline.
- **Card parts:**
  - A 5-step tracker: Applied → Owner review/Accepted → Handover → Receipt → Adopted, with an "ended" step for rejected, withdrawn or cancelled applications.
  - Status chip, arrangement banner and timeline.
  - The applicant's phone, shown to the owner only while pending or accepted.
- **Action buttons** come only from the backend's `allowedActions`. Each one has a confirm dialog and a success toast.
  - **409 STATE_CHANGED:** the card explains what changed and swaps in the fresh application from the error. It does not retry.
  - **404:** the card is removed or the list reloads.

### Deviations from the Stitch designs

- **Accept toast:** doesn't say "… can now see your phone number". The owner's phone is never shared, and it is the applicant's phone that becomes visible to the owner.
- **Indian names and places** instead of the US sample data.
- **Owner view** is built by loading each of your cats' applications, because the backend has no single "received" endpoint. Applications on removed listings don't appear there.
- **Owner cards for open applications** load the application's details themselves, to show the answers (pending) and the latest event (accepted). This means one extra request per open card.
- **Dashboard "Applications" pill** opens the owner view.

### Verification

- `npx tsc --noEmit`, `npx eslint src`: clean.
- Headless Chrome, two accounts at once (owner 9000000001, applicant 9000000003), against `npm run dev` and the backend:
  - Applicant submits an empty form: every field error shows.
  - Applicant applies for Biscuit Test: `POST` 201, redirected to the application page.
  - Owner sees it in Applications received, next to the existing Milo and Pepper applications.
  - Owner accepts (200), then confirms the handover (200).
  - Applicant confirms receipt (200). The card shows Adopted with all 5 steps done.
  - My listings now reads All (4) · Available (2) · Reserved (1) · Adopted (1).
  - No console errors.
- **Test data now:** Biscuit Test is **adopted** by Priya Nair. Milo's two pending applications (Arjun Singh, Priya Nair) and Simba's accepted application (Priya with Rahul M.) were left untouched.
- **Not exercised live:** reject, withdraw, cancel and the 409 paths. They share the same action code as accept and handover.

### Known issues

- "Manage Happy Tails" on completed applications goes to `/dashboard/listings/:id/story`, which is Phase 6.
- On Windows the dev server sometimes returns a 500 with an `EPERM` rename error in `.next/dev/server`; reloading works. It is most likely antivirus scanning, so excluding `frontend/.next` from Windows Defender should stop it.

## Phase 6: Happy Tails story management (2026-12-13)

Adoption completion (handover and receipt) was already built in Phase 5, so this phase is the owner's story page.

### Implemented

- **Manage Happy Tails story** (`/dashboard/listings/:catId/story`), in the focused layout with "Back to my listings". It opens from "Manage Happy Tails story" on adopted rows in My listings, and from "Manage Happy Tails" on completed applications.
- It shows a read-only summary of the cat: photo, name, "Adopted · Read-only listing", city and adoption month.
- **One form with three states**, following the backend:
  - No story yet: "Not published" chip, an empty story box, a consent checkbox and "Publish story".
  - Published (the design): "Published" chip, "Unpublish story" and "Save story changes".
  - Unpublished: "Unpublished" chip. The text is kept, because the backend keeps it. The form asks for consent again and offers "Publish story".
- The story box has a live character counter, the design's privacy note, and "Write at least 20 characters" / 1000 maximum.
- **Unpublish** asks for confirmation in the Phase 4 dialog style.
- **409** (the cat is no longer adopted) or **404** (the story is gone): a toast explains it and the page reloads. It does not retry.
- The page also handles a cat that isn't adopted yet (info message), a cat you don't own, and a missing listing.
- My listings' adopted row ("story published / not published / No Happy Tails story yet") reads the same data, so it updates when you go back.

### Decisions

- **Consent:** the backend needs `consent: true` on every publish or edit. The checkbox is shown whenever saving would make the story public (first publish, or publishing again). When you edit a story that is already public, the consent you gave when publishing it is sent again, so the published state matches the design, which has no checkbox.
- **"Save story changes" stays active** even when nothing changed, as in the design. Saving the same text is harmless.

### Verification

- `npx tsc --noEmit`, `npx eslint src`: clean.
- Headless Chrome with the owner account, on Biscuit Test:
  - My listings → "Manage Happy Tails story" opens the page in the "Not published" state.
  - Submitting empty shows both errors.
  - Publish: `PUT` 200, the chip shows "Published", and the buttons change to Unpublish / Save.
  - Edit and save: `PUT` 200.
  - Unpublish dialog → `DELETE` 200. The chip shows "Unpublished", the text is kept, and consent is asked again.
  - The My listings row reads "Happy Tails story not published".
- **Test data now:** Biscuit Test has an **unpublished** story. The browser test typed its extra sentence at the start ("She purrs at everyone.Biscuit spent…"), so tidy the text before publishing it.
- **Not exercised live:** the 409 path, and opening the page for a cat that isn't adopted.

### Fixed along the way

- `src/app/(site)/cats/[catId]/CatDetailsView.tsx` line 1 had become `""use client";`, which stopped the dev server from building. It was changed back to `"use client";` with the product owner's OK.

### Known issues

- There is no "View on Happy Tails" link yet: the public Happy Tails page is Phase 7.

## Phase 7: Happy Tails, Adoption guide, Saved favourites (2026-12-13)

These pages fix the "page not found" behind the navbar's Happy Tails and Adoption guide links, the footer links, and the dashboard's Favourites pill.

### Implemented

- **Happy Tails** (`/happy-tails`, public):
  - The design's header: a "N completed adoptions" badge, the title and the intro.
  - A 3-column grid of published stories, newest first: 4:3 photo, name with "Adopted Mon YYYY" in sage, city, and the story in the quote style.
  - 12 stories at a time, with "Show more stories" (duplicates are skipped if new stories were published between pages).
  - Loading skeleton, error with retry, and an empty state.
  - The card is a shared `HappyTailCard`, now also used by the Home preview (Home cuts stories at 5 lines).
- **Statistics:** the badge uses `GET /stats` → `catsAdopted`. The backend sends `null` below 10, so the badge is hidden until there are 10 adoptions. Home's stats strip is unchanged.
- **Adoption guide** (`/adoption-guide`, public): the five steps with their tinted icons, and the "Ready to meet a cat?" panel.
  - The footer anchors work: `#before-you-apply` is step 1 and `#handover` is step 4. A scroll margin keeps them clear of the sticky header.
- **Saved favourites** (`/dashboard/favourites`, signed in): a 4-column grid, newest first.
  - **Available, reserved or urgent:** photo with a status chip, a filled heart that removes the cat, name, breed, city and "View profile".
  - **Adopted:** cream card with the "Adopted" chip, and "Remove from favourites".
  - **Removed** (also when the owner's account is suspended): grey placeholder "Listing no longer available", a note and "Remove from favourites".
  - Removing uses the shared saved-cats list, so the toast and the hearts elsewhere update too.
- **Story page:** a "View on Happy Tails" link next to the "Published" chip.

### Deviations from the Stitch designs

- **(Resolved in Phase 8: the backend now sends gender, age and adoption month.)** **Favourite cards show less detail than the design.** `GET /users/me/favourites` returns only name, breed, photo, city/state, availability and urgency: no gender, age, adoption month or removal date. So:
  - Cards show the breed and place, not "Female" or "Kitten · 3 months".
  - Adopted cards say "Adopted · {breed}" instead of "Adopted in Nov 2026".
  - Removed cards say "The owner removed this listing" without a date.
  - Adding those fields to the backend's favourite summary would be a small backend change, if you want them.
- **Adopted favourites have no "View profile".** The backend shows an adopted listing only to its caregiver and its adopter, so for anyone else the link would open "not found". The card offers "Remove from favourites" instead.
- **Urgent available cats** show the "Urgent" chip, as on Explore.

### Verification

- `npx tsc --noEmit`, `npx eslint src`: clean.
- Headless Chrome against `npm run dev` and the backend:
  - **Happy Tails:** `/happy-tails` 200 and `/stats` 200. Two published stories show (Biscuit Test and Coco). The badge is hidden because there are fewer than 10 adoptions.
  - **Adoption guide:** `/adoption-guide#handover` scrolls to step 4, below the header.
  - **Favourites** (second account): Luna (Available) and Milo (Urgent) show.
    - The heart removes Luna (toast "Luna removed from saved cats", card gone).
    - Saving it again from Luna's page brings it back.
- Screenshots compared with the three designs.
- **Not seen live:** adopted or removed favourites (no such saved cats in the test data), the empty states, and "Show more stories" (fewer than 12 stories).

### Notes

- Biscuit Test's story is published again. It still starts with the Phase 6 test sentence ("She purrs at everyone.Biscuit…"), so tidy it on the story page.

## Phase 8: Quality pass (2026-12-13)

Scope chosen by the product owner: a quality pass with no new tools (no Vitest or Playwright, no production build).

### Done so far

- **Automated sweep** of every page at 390px (phone) and 1280px (desktop), with both test accounts. It checked the page title, one `h1`, sideways scrolling, images without alt text, buttons or links without a name, inputs without a label, duplicate ids, and browser storage.
- **Fixed: desktop pages scrolled sideways** (Explore, the listing form, Applications).
  - The cause: screen-reader-only text used `width: 1`, which MUI reads as **100%**, not 1px.
  - There is now one shared `visuallyHidden` style in `src/lib/a11y.ts` with real pixel sizes, used in all three places.
- **Fixed: "Manage listing" on your own cat's page** pointed to `/dashboard/listings/:id`, which doesn't exist. It now opens that cat's row in My listings.
- **Fixed: unknown URLs** now have the browser-tab title "Page not found".
- **Fixed: dashboard cards on phones.** The button squeezed the text ("NEEDS YOUR DEC…", 3-line titles). On phones the button now sits on its own line under the text.
- **Security rules re-checked in the code:**
  - No token in localStorage, sessionStorage or `document.cookie`; every request sends the session cookie (`withCredentials`).
  - No `dangerouslySetInnerHTML` and no `console.log`.
  - The public owner card shows display name, city/state, member-since and bio only.
  - Phone numbers appear only where allowed: the applicant's phone for the owner while pending or accepted, and your own phone to you.
- **Every internal link** points to a route that exists.
- **No issues** with image alt text, unnamed buttons or links, or duplicate ids. The "unlabelled inputs" the sweep flagged are MUI's hidden helper inputs, which screen readers skip.

- **Fixed: the dashboard "Applications" pill counted one thing and opened another.**
  - The number is `GET /users/me/applications`: applications **you sent** for other people's cats. But the pill opened the owner tab (applications **received**).
  - It is now "My applications" and opens `/dashboard/applications?view=applicant`.
  - Received applications that need you are already listed under "Your turn".
- **Saved-cat cards now match the design.** This needed a small backend change, approved by the product owner:
  - `GET /users/me/favourites` now also returns `gender`, `ageCategory`, `age` and `adoptionMonth` ("YYYY-MM", only while the cat shows as adopted).
  - Files: `favourite.service.ts`, `favourite.openapi.ts`, and `cat.dto.ts` (`mapAge` is now exported, so ages look the same as on Explore).
  - New test in `favourites.test.ts`. All 179 backend tests pass.
  - **No removal date, on purpose.** "removed" covers both deleted listings and suspended owners, and a date (which only deletions have) would tell them apart. Removed cards still say "The owner removed this listing", with no date.
  - Cards now show "Female", "Kitten · 3 months · Indian Domestic", the city, and "Adopted in Nov 2026". Checked live with the second account.
- **Re-checked Story, Applications and Profile at both widths:** no issues.

- **Fixed: on phones, the adoption tracker scrolled sideways** and showed only 2 of its 5 steps. Below 600px it is now a vertical list (dot, then label and date). Wider screens keep the design's horizontal row.
- **Added "Skip to main content"** as the first Tab stop on every page (`app/layout.tsx`, styled in `globals.css`). It is hidden until focused and jumps to `#main-content`.
- **Re-checked Application detail** at both widths after the dev-server restart: no issues.

### Keyboard checks (headless Chrome, real key presses)

- **Home Tab order:** Skip link → logo → Explore cats → Happy Tails → Adoption guide → List a cat → Dashboard → account menu → page content. Every element reached with Tab shows the focus ring.
- **Dialogs** (Remove listing, cancelled without removing anything):
  - Enter opens the dialog with focus inside it, and Tab cycles Close → Keep → Remove.
  - Escape closes it, and focus returns to the "Remove listing" button.
- **Photo reorder grip:** an arrow key moves the photo and the live region announces "Photo moved to position 2 of 2". Not saved.

### Result

- `npx tsc --noEmit` and `npx eslint src`: clean. Backend `npm test`: 179 passed.
- Every page was swept at 390px and 1280px with both accounts. No sideways scrolling, one `h1` and a proper title on each page, no unnamed buttons or links, no missing alt text, no duplicate ids, and nothing in browser storage.

### Not covered (out of the chosen scope)

- Automated unit or end-to-end tests (Vitest / Playwright) and a production `next build`. These can be added later.
- Screen-reader testing with a real reader (NVDA / VoiceOver), and real phones. The checks above used headless Chrome.

## Next steps

- Review Phase 7: Happy Tails, the Adoption guide, and Saved favourites (try the heart).
- Review Phase 8. All planned phases are built.
