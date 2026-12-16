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

## Batch 2 · Core transport operations

The customer milestone passed its integration test before vehicle work. The vehicle and pricing milestone passed four tests before trip integration. Manual-price trip operations passed two tests before snapshot integration. The final suite includes 15 Batch 1 tests and eight Batch 2 tests.

| Verification | Result |
| --- | --- |
| Customer API | Normalized duplicates, owner-specific uniqueness, search, deterministic pagination, validation, editing and cross-owner access passed. |
| Vehicle and pricing | One profile per owner, stale settings rejection, numeric limits and rounding passed. Reference example yielded 60 km and ₹480 fuel, ₹180 wear, ₹300 time, ₹100 extras, ₹1,060 break-even, ₹1,325 target and ₹1,500 opening. |
| Trip operations | Transition matrix, manual confirmation, stale writes, paid cancellation guard, terminal states, deletion and foreign references passed. |
| Snapshot storage | Preservation after settings edits, stale versions, rejection of submitted totals, distance invalidation, locked confirmed quotes and below-cost warning passed. |
| Browser | Headless Chrome registered and logged in through Vite, saved vehicle settings, created a customer inline, saved an enquiry, calculated and saved a quote, confirmed, started and completed the trip. Refresh showed Completed. Checked page width at 360px and 1280px. Used a temporary script and guarded local test database. |
| Regression | npm --prefix server test passed 23/23. npm --prefix client run build and git diff --check passed. |

Run each integration file with NODE_ENV=test from server, or use the complete npm test script. Payment-dependent customer metrics await Batch 3.
