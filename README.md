# Crypto Alerts Web

A small web app for the [crypto-alerts](../crypto-alerts) backend. Register, log in, create
price alerts for coins (for example "bitcoin goes above 100000"), watch them fire, and see the
latest prices. React + TypeScript + Vite, TanStack Query for server data, plain CSS (light and
dark mode follow the system setting).

## Run it with the backend

1. Start Redis (the backend keeps sessions there) and the backend. For plain http on localhost
   the backend must run with the session cookie not marked Secure:

   ```
   SESSION_COOKIE_SECURE=false ./gradlew bootRun
   # or: java -jar crypto-alerts.jar --server.servlet.session.cookie.secure=false
   ```

   Add `--alerts.polling.interval-ms=5000` to see alerts fire quickly.

2. Start the web app:

   ```
   npm install
   npm run dev
   ```

   Open http://localhost:5173.

The dev server proxies `/api` to the backend, so the browser sees one origin and the backend
needs no CORS settings.

## Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `BACKEND_URL` | `http://localhost:8080` | Where the dev server forwards `/api` (see `.env.example`). |

Example: `BACKEND_URL=http://localhost:8084 npm run dev`. There are no secrets in this repo.

## Scripts

- `npm run dev` start the dev server
- `npm run build` type-check and build into `dist/`
- `npm test` run the Vitest tests
- `npm run lint` run ESLint

## Layout

```
src/api.ts            every backend call: CSRF, cookies, error messages, 401 signal
src/App.tsx           asks /api/auth/me, shows AuthScreen or Dashboard
src/AuthScreen.tsx    login / register
src/Dashboard.tsx     header, create form, alert table, prices panel
src/*.test.ts(x)      Vitest + Testing Library tests
```

## How login and CSRF work in the client

- The server sets an HttpOnly `SESSION` cookie at login. Scripts cannot read it; every request
  just uses `credentials: 'include'` so the browser sends it.
- Every POST and DELETE must carry the `X-XSRF-TOKEN` header, copied from the `XSRF-TOKEN`
  cookie. `api.ts` reads that cookie fresh on each such request and never keeps it in a
  variable, because the backend issues a new token at login. If the cookie is missing (first
  visit, or after logout) it calls `GET /api/auth/csrf` first. If a request gets 403 it fetches
  a new token and retries once.
- A 401 from anywhere except login and `/api/auth/me` calls the `onLoggedOut` listener, and
  `App` then clears cached data and shows the login screen.
- On page load `App` calls `/api/auth/me`, so a refresh keeps you logged in as long as the
  session cookie is valid.
- Creating an alert sends a random `Idempotency-Key` per form submission; it is reused only if
  the same input is submitted again after a failure.

## Known limits

- The backend returns no message text for validation errors (bare 400) or a wrong password
  (bare 401), so the client shows its own wording for those.
- No rate limiting or email verification (those are backend matters).
- Tested against Chromium-based browser only.
