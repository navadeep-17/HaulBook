# HaulBook verification record

## Batch 1 · M01–M03 · 16 December 2026

Local environment used Node.js 26.15.0, npm 11.21.3, MongoDB 8.0.40, driver 7.10.0, Express 5.3.0, React and React DOM 19.3.1, Vite 8.4.4. The tested Node version satisfies Vite's declared ^20.19.0 or >=22.12.0 and the driver's >=20.19.0. Other Node versions and a clean installation have not been exercised.

Run `npm --prefix server test` from the root with local MongoDB on 127.0.0.1:27017. The npm script sets NODE_ENV=test. Each integration test creates a separate haulbook_<32 hex digits>_test database. Cleanup checks test mode, the generated name and successful creation before dropping that database. The fixtures do not load development connection settings. Running integration files directly requires NODE_ENV=test.

| Check | Observed result |
| --- | --- |
| M01 initial suite | 7/7 passed |
| M02 cumulative suite | 14/14 passed |
| Final Node suite | 15 passed, 0 failed, 0 skipped, 5.91 seconds |
| tests/unit/foundation.test.js | 5 passed covering settings, cleanup guard, paise, IST boundary and email |
| tests/integration/foundation.test.js | 2 passed covering index definitions and repeated initialization, health, errors and tracing. The 503 path uses an injected ping failure. |
| tests/integration/auth.test.js | 8 passed covering registration, unique email, hashing, cookies, restoration, rotation, logout, expiry, credentials, unauthorized requests, Origin, CSRF, rate limits, validation and two owners |
| Development database | Ping succeeded. Initialized 13 secondary indexes across users (1), sessions (2), vehicles (1), customers (2), trips (5) and expenses (2). |
| Startup | node --env-file=.env src/server.js from server returned HTTP 200 ready on /api/health and exited 0 on SIGTERM |
| Production assets | npm --prefix client run build passed, 26 modules transformed |
| Browser smoke check | Temporary headless Chrome profile with Vite port 5173, Express on 127.0.0.1:4000 and an isolated test database. Protected redirect, registration, sign-in, refresh, logout, second login and forced server expiry passed. |
| Responsive widths | No page overflow on account forms and home at 360px or home at 768px and 1280px. Desktop login also fit. Height was 800px. |
| Repository | git diff --check passed |

The Chrome check used a temporary local script outside the repository. Repeat manually using the README. Verify keyboard focus, error announcements, text contrast, real mobile devices and production HTTPS separately. The production cookie flag was asserted at HTTP header level. No deployed TLS environment was tested.

## Remaining traceability

TC-001 covers authentication and independent account sessions here. Cross-owner access to business records remains pending with the relevant modules. TC-008 is partial. TC-002 through TC-007, the 1,000-trip performance measurement and full workflow acceptance await later milestones. TC-009 is conditional on P1. No Code0 review is recorded by these tests.
