# PawHome Frontend

Next.js (App Router) + TypeScript + MUI frontend for the PawHome cat adoption platform.
It talks to the PawHome API in `../backend`.

## Run locally

1. Start the backend (`cd ../backend && npm run dev`). Its `CORS_ORIGINS` must include `http://localhost:3000`.
2. Copy `.env.example` to `.env.local` and check `NEXT_PUBLIC_API_URL` (default `http://localhost:5000/api/v1`).
3. `npm install`, then `npm run dev` and open http://localhost:3000.

## Scripts

| Command              | What it does                     |
| -------------------- | -------------------------------- |
| `npm run dev`        | Development server               |
| `npm run build`      | Production build (also type-checks) |
| `npm start`          | Run the production build         |
| `npm run lint`       | ESLint                           |
| `npx tsc --noEmit`   | Type-check only                  |

## Structure

```
src/
  app/                 Routes. (account)/ = pages that need login (shared layout + guard)
  components/
    layout/            Header, mobile drawer, account sidebar, footer
    common/            Loading, empty, error states, page header, confirm dialog
    auth/              RequireAuth guard
  config/              env and navigation
  lib/
    api/               Axios client, error mapping, response types, endpoint functions
    auth/              AuthProvider (session state) and session events
    hooks/             useApiResource (load data), useAsyncAction (run actions)
  theme/               MUI theme (design tokens)
```

## Rules this codebase follows

- The session is the backend's HTTP-only cookie. No tokens in localStorage or sessionStorage.
- Every API call goes through `src/lib/api`. Screens get an `AppError` on failure.
- Application action buttons come from the backend's `allowedActions`, never from frontend status checks.
- On `409 STATE_CHANGED`: explain, reload the resource, show the latest state, never repeat the action automatically.

Progress, decisions and known issues: see `DEVELOPMENT_PROGRESS.md`.
