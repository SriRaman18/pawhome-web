# PawHome: API calls, page by page

Every request the frontend sends to the backend, which page sends it, why, and where
calls could be combined. All paths start with `http://localhost:5000/api/v1`.

> **Reading the Network tab:** in development every page sends its GET requests **twice**.
> The first copy is cancelled (`NS_BINDING_ABORTED` in Firefox). That is React Strict
> Mode mounting each page twice to catch cleanup bugs; production sends each request once.
> A `304` instead of `200` means "not changed since last time": the browser reuses its saved
> copy (ETag). Both are normal. The counts below are production counts.

---

## 1. How the frontend talks to the backend

| Piece | File | What it does |
| --- | --- | --- |
| Axios client | `src/lib/api/client.ts` | One shared client. `withCredentials: true` sends the HTTP-only `ph_session` cookie with every request. The JWT is never stored in JavaScript. |
| API modules | `src/lib/api/*.ts` | One small function per endpoint (`catsApi.search`, `applicationsApi.act`, …). Pages never write URLs themselves. |
| `useApiResource` | `src/lib/hooks/useApiResource.ts` | Loads data for a screen. It cancels the old request when you leave or change the key, and offers `reload()` / `setData()` after an action. |
| `collectAll` | `src/lib/api/favourites.ts` | Reads every page of a paginated list (50 per page) and joins them. Used where we need the whole list, not one page. |
| Error handling | `src/lib/api/errors.ts` | Turns API errors into `{ kind, message, details }`. `state_changed` (409) carries the fresh resource in `details`. |

---

## 2. Calls made on every page (app-wide)

These come from providers that wrap the whole app, not from a page.

| When | Call | Purpose | File |
| --- | --- | --- | --- |
| App starts, and after login/logout | `GET /users/me` | "Who am I?" Returns the signed-in user or 401. Decides the header (Log in vs avatar) and protects signed-in pages. | `lib/auth/AuthProvider.tsx` |
| Right after sign-in is known | `GET /users/me/favourites?page=N&limit=50` (all pages) | IDs of cats you saved, so every heart on every cat card shows filled/empty correctly. | `lib/favourites/SavedCatsProvider.tsx` |
| Same moment | `GET /users/me/cats?page=N&limit=50` (all pages) | IDs of your own cats, so no heart appears on them (you can't save your own cat). | `SavedCatsProvider.tsx` |
| Click a heart | `PUT /users/me/favourites/:catId` / `DELETE /users/me/favourites/:catId` | Save or unsave. The heart changes at once and rolls back if the API refuses. | `SavedCatsProvider.tsx` |
| Click "Log out" | `POST /auth/logout` | Clears the session cookie on the server. | `AuthProvider.tsx` |

**Signed-in cost:** at least 3 requests before the first page has done anything
(`/users/me` + favourites + my cats). A guest sends just 1.

---

## 3. Public pages

### Home: `/`

| Call | Purpose |
| --- | --- |
| `GET /stats` | Counts for the hero strip (cats listed, completed adoptions, active members). Each is `null` below 10, and the strip is hidden until all three are numbers. |
| `GET /cats?sort=newest&limit=3` | The 3 newest available cats for "Cats looking for a home", plus `pagination.total` for "Browse all N cats". |
| `GET /happy-tails?limit=2` | Two published stories for the Happy Tails preview. The section is hidden if there are none. |

**Total:** 3 (+ app-wide calls).

### Explore: `/cats`

| Call | Purpose |
| --- | --- |
| `GET /cats?search=&state=&city=&breed=&gender=&ageCategory=&urgent=&includeReserved=&sort=&page=&limit=12` | The filtered, sorted, paginated cat list. Sent again each time a filter, the sort or the page changes (the old request is cancelled). |

**Total:** 1 per filter change.

### Cat details: `/cats/:catId`

| Call | Purpose |
| --- | --- |
| `GET /cats/:catId` | Everything on the page: photos, health, personality, the owner card (display name, city, member since, bio; never phone, full name or address). For signed-in users it also returns `isSaved`, `isOwner`, `activeApplicationId` and the owner-only fields when it is your cat. |
| `GET /cats/:catId/similar` | Up to 3 "Similar cats" at the bottom. |

**Total:** 2.

### Happy Tails: `/happy-tails`

| Call | Purpose |
| --- | --- |
| `GET /happy-tails?page=1&limit=12` | First 12 published stories. |
| `GET /happy-tails?page=N&limit=12` | Next 12, when you press "Show more stories". |
| `GET /stats` | Only `catsAdopted`, for the "N completed adoptions" badge. |

**Total:** 2 (+1 per "Show more").

### Adoption guide: `/adoption-guide`

No API calls. The page is static text.

### Log in: `/login`, Register: `/register`

| Call | Purpose |
| --- | --- |
| `POST /auth/login` `{ phone, password }` | Checks the password and sets the `ph_session` cookie. Returns the user. |
| `POST /auth/register` `{ fullName, phone, password, location: { state, city } }` | Creates the account, sets the cookie, returns the user. |

After either one, the app-wide favourites/my-cats lists load for the new user.

---

## 4. Signed-in pages

### Dashboard: `/dashboard`

| Call | Purpose |
| --- | --- |
| `GET /users/me/dashboard` | "Your turn" and "Waiting on others": every active application you are part of, plus listings that need a reopen/remove decision. |
| `GET /users/me/cats?page=1&limit=1` | Only `pagination.total`, for the "My listings N" pill. |
| `GET /users/me/applications?limit=1` | Only `pagination.total`, for the "My applications N" pill (applications **you sent**). |
| `GET /users/me/favourites?page=1&limit=1` | Only `pagination.total`, for the "Favourites N" pill. |

**Total:** 4. Three of them fetch one item only to read a number. See idea **B**.

### My listings: `/dashboard/listings`

| Call | Purpose |
| --- | --- |
| `GET /users/me/cats?page=N&limit=50` (all pages) | All your listings with owner fields: `allowedActions`, `needsDecision`, `pendingApplications`, `happyTail`. Tab counts are computed from this list. |
| `DELETE /cats/:catId` | "Remove listing" (after the dialog). Pending applications are declined by the backend. |
| `POST /cats/:catId/reopen` | "Reopen listing" after a cancelled arrangement. |

**Total:** 1 (+ the action you take).

### List a cat: `/dashboard/listings/new`

| Call | Purpose |
| --- | --- |
| `POST /uploads/signature` `{ purpose: "cat" }` | A short-lived Cloudinary signature for one photo. One per photo. |
| `POST https://api.cloudinary.com/.../image/upload` | The browser uploads the photo **straight to Cloudinary**, not through our backend. Returns `publicId` + `url`. |
| `POST /cats` | Creates the listing with the uploaded photos' `publicId`s. The backend re-checks every photo is really yours. |

**Total:** 2 per photo + 1.

### Edit listing: `/dashboard/listings/:catId/edit`

| Call | Purpose |
| --- | --- |
| `GET /cats/:catId` | Fills the form. Owner fields say whether editing is allowed (`allowedActions.edit`). |
| Signature + Cloudinary upload | For each new photo (as above). |
| `PATCH /cats/:catId` | Saves only what's sent; `null` clears optional fields. 409 if the cat was reserved/adopted meanwhile. |

### Manage Happy Tails story: `/dashboard/listings/:catId/story`

| Call | Purpose |
| --- | --- |
| `GET /cats/:catId` | The cat summary and its `happyTail` (story, published or not) and `canShareHappyTail`. |
| `PUT /cats/:catId/happy-tail` `{ story, consent: true }` | Publish or save changes. Public at once. |
| `DELETE /cats/:catId/happy-tail` | Unpublish (the text is kept). |

### Applications & adoption progress: `/dashboard/applications`

**Owner tab ("Applications received"):**

| Call | Purpose |
| --- | --- |
| `GET /users/me/cats?page=N&limit=50` (all pages) | Your cats' IDs. The backend has no "all applications I received" endpoint, so we go cat by cat. |
| `GET /cats/:catId/applications` × **every cat** | Each cat's applications (summaries, no answers). |
| `GET /applications/:id` × **every open card** | The answers (pending) and latest timeline entry (accepted), which summaries don't include. |

**Applicant tab ("My applications"):**

| Call | Purpose |
| --- | --- |
| `GET /users/me/applications?page=N&limit=50` (all pages) | Every application you sent, with the owner shown only by display name. |

**Actions on a card** (buttons come from the backend's `allowedActions`):

| Call | Purpose |
| --- | --- |
| `POST /applications/:id/accept` | Owner accepts. The cat becomes reserved and the other pending applications are declined. |
| `POST /applications/:id/reject` | Owner declines. |
| `POST /applications/:id/withdraw` | Applicant withdraws a pending application. |
| `POST /applications/:id/cancel` | Either side cancels an accepted arrangement. |
| `POST /applications/:id/confirm-handover` | Owner confirms they handed the cat over. |
| `POST /applications/:id/confirm-receipt` | Applicant confirms receipt. The adoption is completed. |

Each action returns the updated application, so the card updates without reloading.
A 409 carries the fresh application, which is shown instead and not retried.

**Owner tab cost:** `1 + (number of cats) + (number of open applications)`. With 4 cats and
2 open applications (Ananya's account today) that is **7 requests**. This grows with every listing. See idea **A**.

### One listing's applications: `/dashboard/listings/:catId/applications`

| Call | Purpose |
| --- | --- |
| `GET /cats/:catId` | The cat's name and photo for the header. |
| `GET /cats/:catId/applications` | That cat's applications. |
| `GET /applications/:id` × every open card | Answers / latest event (same as above). |

### Application page: `/applications/:applicationId`

| Call | Purpose |
| --- | --- |
| `GET /applications/:id` | The full application: answers, timeline, and the other side (owner: applicant's name and phone while pending/accepted; applicant: owner's display name only). |
| Action calls | As above. |

### Apply to adopt: `/cats/:catId/apply`

| Call | Purpose |
| --- | --- |
| `GET /cats/:catId` | The cat summary, plus `isOwner` / `activeApplicationId` to block applying to your own cat or twice. |
| `POST /cats/:catId/applications` `{ answers, phoneConsent: true }` | Sends the application, then goes to its page. |

### Saved favourites: `/dashboard/favourites`

| Call | Purpose |
| --- | --- |
| `GET /users/me/favourites?page=N&limit=50` (all pages) | Saved cats with availability, gender, age and adoption month. |
| `DELETE /users/me/favourites/:catId` | Heart / "Remove from favourites" (through the shared saved-cats list, so hearts elsewhere update). |

### Profile: `/profile`

| Call | Purpose |
| --- | --- |
| `POST /uploads/signature` `{ purpose: "avatar" }` + Cloudinary upload | New profile photo. |
| `PATCH /users/me` | Saves the profile: full name, location, bio, and the new photo's `publicId`. (The display name, e.g. "Ananya K.", is derived from the full name by the backend.) |
| `DELETE /users/me/photo` | Removes the profile photo. |
| `PATCH /users/me/password` | Changes the password (current password required). |

The page has no GET of its own: it uses the user already loaded by `GET /users/me`.

---

## 5. Can we combine calls?

### The rule of thumb

Combine calls when **one screen always needs them together, they belong to the same
person, and they change together**. Keep them separate when:

- **One is public and one is private.** Public data (cats, stories, stats) can be cached and
  shared. Mixing in private data makes the whole response private.
- **They load at different moments.** "Similar cats" sits at the bottom of a page. Loading it
  separately lets the top appear first.
- **One failing shouldn't break the other.** If stats fail, Home still shows cats.
- **The same data is reused on many pages.** `GET /stats` is cached by the browser (304) and
  used by Home and Happy Tails.

Fewer requests is not a goal in itself. Each request here is small and fast.
The real problem is a number of requests that **grows with your data** (A and C below).

### Recommended (worth doing)

#### A. Owner applications in one call (biggest win)

**Today:** `1 + cats + open cards` requests (7 now, more with every listing). It also misses
applications on listings you removed.

**Idea:** a backend endpoint for "applications I received", e.g.
`GET /users/me/applications?role=owner` (or `GET /users/me/received-applications`), returning:

- summaries for every cat you own, in one query (`Application.find({ ownerId: me })`), and
- for **open** applications only, the answers and the latest timeline entry. The owner card needs
  these, and the backend already has the rules for what the owner may see.

**Result:** the owner tab goes from 7+ requests to **1**, whatever the number of cats.
The per-listing page could use the same endpoint with `?catId=`.

**Backend work:** one service function (most of the DTO code already exists in
`application.dto`), a route, OpenAPI docs and tests. **Medium.**

#### B. Dashboard counts inside the dashboard response

**Today:** 4 requests. Three of them download one item just to read `pagination.total`.

**Idea:** add `counts: { listings, applicationsSent, favourites }` to `GET /users/me/dashboard`.
The backend counts with three cheap `countDocuments` queries it can run in parallel.

**Result:** 4 → **1** request.

**Backend work:** a few lines in `dashboard.service.ts`, its OpenAPI schema and a test. **Small.**

#### C. "Which cats are saved / mine" in one small call

**Today:** on sign-in the app reads **all pages** of favourites and of your cats, full
records, only to keep two lists of IDs for the hearts.

**Idea:** either

1. `GET /users/me/cat-ids` → `{ saved: ["…"], own: ["…"] }`: one tiny response, or
2. add `isSaved` to each card in `GET /cats` when signed in (the endpoint would read the
   session optionally, as `GET /cats/:id` already does).

**Option 1 is recommended.** It keeps `GET /cats` public and cacheable, and one response
covers hearts on every page.

**Result:** 2+ paged requests → **1** small one.

**Backend work:** one route and two `distinct("catId")`-style queries. **Small.**

### Possible, but not recommended

| Idea | Why not |
| --- | --- |
| One `GET /home` with stats + cats + stories | Three independent sections. Today each appears as soon as its data arrives, and one failing doesn't hide the others. `/stats` is also reused on Happy Tails. Saving 2 small public requests isn't worth losing that. |
| Put "similar cats" inside `GET /cats/:id` | The details page would wait for the similar-cats query before showing anything. Similar cats are below the fold, so loading them second is better. |
| Put the happy-tails total into `/stats` for the badge | `/stats` is already cached and shared. The badge costs nothing extra. |
| Skip `GET /cats/:id` on the edit / story / apply pages by passing data from the previous page | Users arrive from bookmarks, reloads and links too, and the data may have changed (that's what the 409 handling protects). The page must ask the server for the current state. |
| Combine the photo signature with the upload | The browser uploads straight to Cloudinary so photos never pass through our server. The signature must come first, from our backend. Two steps are the design. |

### Already done right (no change needed)

- **Actions return the updated resource.** Accept, reject, publish, PATCH and so on don't
  trigger a reload: the screen uses the response. A 409 carries the fresh state too.
- **Cancelled requests:** leaving a page or changing a filter cancels the old request, so a slow
  answer never overwrites a newer one.
- **Hearts are optimistic:** they change immediately and roll back on error.
- **Browser caching:** unchanged GETs come back as 304 with no body.

---

## 6. Summary

| Page | Requests now | After A / B / C |
| --- | --- | --- |
| Any page, signed in (app start) | 3+ | **2** (C) |
| Home | 3 | 3 |
| Explore | 1 per change | 1 |
| Cat details | 2 | 2 |
| Happy Tails | 2 | 2 |
| Dashboard | 4 | **1** (B) |
| My listings | 1 | 1 |
| Applications (owner tab) | 1 + cats + open cards (7 today) | **1** (A) |
| Applications (applicant tab) | 1 | 1 |
| One listing's applications | 2 + open cards | **2** (A with `?catId=`) |
| Application page | 1 | 1 |
| Apply | 1 + submit | 1 + submit |
| Favourites | 1 | 1 |
| Story | 1 + action | 1 + action |
| Create / edit listing | (1) + 2 per photo + save | same |
| Profile | 0 + action | same |

**Suggested order:** **B** (smallest, quick win) → **C** (small, every signed-in page) →
**A** (biggest gain, most work). Each is a backend change plus a small frontend switch, and
each can ship on its own.
