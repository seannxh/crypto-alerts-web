# Crypto Alerts Web

A mobile-first web app for the [crypto-alerts](https://github.com/seannxh/crypto-alerts) backend.
Register, log in, set price alerts for coins (for example "bitcoin goes above 100000"), watch
them fire, and follow live prices. It is built to feel like a phone app: a bottom tab bar, big
touch targets, bottom sheets, a floating "New alert" button, and a full-screen sign-in. On a
desktop browser it sits in the middle of the screen as a phone-width app.

React + TypeScript + Vite, TanStack Query for server data, plain CSS with no UI library and no
icon library. Light and dark themes follow the device, and can be set in the Account tab.

## The app

| Tab | What it shows |
| --- | --- |
| Home | A summary card (active, fired, slots left), your markets, and recent activity. |
| Alerts | Every alert, with search and an All, Active and Fired filter. Tap one for details and delete. |
| Markets | Live price of every coin you are watching, with a small chart of what happened since you opened the app. |
| Account | Your email, theme (system, light, dark), and log out. |

The new-alert form has a coin picker: it lists the 250 biggest coins from the backend (`GET /api/coins`), narrows them as you type by name or symbol, and works with the keyboard. Any other CoinGecko id can still be typed. If the list can't be loaded, a short built-in list is offered instead.

Details that matter on a phone: inputs are 16px so iOS never zooms, the layout respects the notch
and home bar (safe areas), tapping the dark area or pressing Escape closes a sheet, the alert form
reads the alert back as a sentence before you save, deleting asks to confirm, and phones that
support it give a small vibration when an alert is created or deleted. Motion is switched off for
people who ask for reduced motion.

## Design language

The look is quiet and premium: deep onyx surfaces (or warm ivory in the light theme), hairline
borders, champagne gold used sparingly, and serif type for headings and numbers with a clean sans
for everything you read or tap.

- **Colour:** neutrals carry the page, and gold marks what matters (the active tab, the main
  button, focus rings, the fired alert). Green and red are kept for price direction and status.
- **The black card:** the Home summary stays dark in both themes, so it reads like a premium card
  on any background.
- **Type:** headings and big numbers use the system serif (`ui-serif`, Iowan Old Style,
  Palatino, Georgia), and small labels are spaced-out uppercase. Nothing is downloaded, so no
  font loads and nothing flashes.
- **Coins:** each coin is a monogram in a thin ring tinted with a colour derived from its name,
  so a coin is recognisable at a glance without any logo images.
- **Surfaces:** a floating glass tab bar, gold-edged bottom sheets, and toasts with a soft blur.
- **Tokens:** every colour, radius and shadow is a CSS variable at the top of `src/styles.css`,
  defined once for dark and once for light, so a new theme is one block of variables.
## Install it on a phone

The app has a web app manifest, so a phone can add it to the home screen and open it full screen
(in Chrome: menu, Install app, or in Safari: Share, Add to Home Screen). To open the dev server
from a phone on the same network, run `npm run dev -- --host` and visit the address it prints.
There is no offline mode yet.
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
src/queries.ts        data hooks that refresh every 10 seconds, and the price history
src/App.tsx           asks /api/auth/me, shows AuthScreen or AppShell
src/AuthScreen.tsx    full-screen login and register
src/AppShell.tsx     app bar, tab bar, floating button and the two sheets
src/HomeTab.tsx, AlertsTab.tsx, MarketsTab.tsx, AccountTab.tsx   the four screens
src/Sheet.tsx         bottom sheet built on the browser's own <dialog>
src/alerts.ts, priceHistory.ts, format.ts   small pure functions, all unit tested
src/styles.css        design tokens (light and dark) and every component style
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
- The price charts only know what happened since the app was opened, because the backend keeps no price history.
- Tested in a Chromium-based browser at phone and desktop size. Safari and real phones are not tested yet.
- No offline mode or push notifications yet.
