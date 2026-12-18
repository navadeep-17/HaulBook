# HaulBook verification record

## Final Code0 review · 18 December 2026

All 60 MongoDB-backed server tests passed (10.28 seconds, zero failures/skips), including the new non-integral target rounding case and 101 tied completed records at the route-history sample boundary. The pricing test file independently passed 4/4. Frontend production build passed with 40 modules; browser syntax and whitespace checks passed.

`NODE_ENV=test node server/scripts/browser-qa.mjs` passed the full synthetic Chrome workflow at 320/360/390/430/768/1024/1280/1440 widths. Added checks verify storage write denial prevents payment creation, 503 leaves same-key retry available, a lost successful response can be retried in the same tab, refresh finds the stored receipt, and the ledger has exactly two receipts totalling 150,000 paise at that recovery stage. The native payment fieldset legend assertion passed. An initial assertion incorrectly selected Start trip as the first primary button; the selector was corrected before the successful run. Physical-device and screen-reader checks remain pending.

Code0's reported checks and independent results are distinguished in [the activity log](AI-DEVELOPMENT-LOG.md). Historical hosted run [50291322347](https://github.com/navadeep-17/HaulBook/actions/runs/50291322347) succeeded on 128e071; the final commit's hosted result is verified in the handoff. No new production deployment or infrastructure was created.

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

## Batch 3 · Financial management

The M08 suite passed all seven payment tests on local MongoDB before expense implementation. The cumulative server suite passed 32/32 (23 prior tests, seven payment tests and two expense tests). All financial integration tests used the existing random test databases and cleanup guard.

- Three further runs of the three concurrency cases passed 9/9. Competing ₹700 payments against ₹1,000 produced one accepted receipt, identical concurrent submissions returned the same receipt, and cancellation and payment could not both succeed.
- The ledger tests covered advance and full collection, stale or conflicting intents, owner isolation, completed dues from a previous month, 1,000-entry cap and unchanged state after rejected requests. Expense tests reconciled general and linked entries, edits, deletes, filters and retained cancelled-trip costs.
- Chrome exercised registration through collection using an isolated database. It dropped a successful advance response, verified locked fields and retried the same receipt. A ₹2,400 trip with ₹1,000 and ₹500 receipts showed ₹900 outstanding. After collecting ₹900 and refreshing, the trip was completed, fully paid and retained the ₹100 toll. Dues emptied. Financial forms fit at 360px and refreshed details fit at 1280px.
- The initial browser check compared CSS-capitalized visible status text with a lowercase API value. The rerun asserted the status element and financial values independently.
- Production build and git diff --check passed. The Chrome harness was temporary. Real-device and full accessibility checks remain pending.

## Batch 4 · Dashboard and monthly reports

The complete Node suite passed 37/37 with zero failures and skips on local MongoDB (13.01 s). The five new reporting integration tests use the guarded database fixture. They cover empty accounts, malformed queries, authentication, owner isolation, month and year boundaries, leap days, receipts spanning months, advances, actual expenses on cancelled trips, negative surpluses, daily reconciliation, ranking ties, current dues, upcoming schedules and deterministic bounded activity.

| Same-month synthetic ledger (INR) | Before final receipt | After final receipt |
| --- | ---: | ---: |
| Completed revenue | 2,400 | 2,400 |
| Collections | 1,500 | 2,400 |
| Expenses | 850 | 850 |
| Operating surplus | 1,550 | 1,550 |
| Cash surplus | 650 | 1,550 |
| Current dues | 900 | 0 |
| Completed count | 1 | 1 |

The independent December/January fixture yielded December revenue ₹100, collections ₹510 and expenses ₹900. January had revenue ₹2,400, collections ₹1,000 and expenses ₹10. Both months returned ₹1,000 in current dues. The receipt at 18:30 UTC on December 31 contributed to January.

Headless Chrome used a temporary profile, Vite, Express and an isolated database. Registration, login, vehicle setup, inline customer creation, enquiry, quotation, confirmation, advance, trip start, three linked expenses, completion and partial collection produced the first column above. Recording the balance updated both surplus and collections as expected. Editing an expense by ₹10 updated the report. Deletion updated both screens and matched the remaining database expense records. Switching to February 2024 produced 29 daily rows. Both screens fit at 360, 768 and 1280 pixels. An initial harness timing issue was resolved by waiting for registration success before filling the sign-in form.

Verification commands were npm --prefix server test, npm --prefix client run build and git diff --check. The temporary browser harness stayed outside the repository. Separate reporting reads may reflect concurrent writes at different instants. Production performance measurement and full accessibility verification belong to release hardening.

## Batch 5 · M11 hardening

All 38 Node tests passed, zero skipped or failed, in 12.15 seconds. The original 37 remain. The production build passed (35 modules), and git diff --check passed. A clean offline npm ci from each lockfile and production frontend build also passed in an isolated directory.

Run the additional evidence scripts from the root:

- `NODE_ENV=test node server/scripts/performance.js` for guarded 1,000-trip timings and representative MongoDB query plans.
- `NODE_ENV=test node server/scripts/browser-qa.mjs` for the full synthetic Chrome workflow, interrupted-payment refresh, error/retry, account isolation, cancellation, persistence, tab return, keyboard menu and eight responsive widths.
- `npm --prefix client run build` then `node server/scripts/production-smoke.mjs` for isolated production startup, security headers, static bundle, health, secure cookie attributes, CSRF-authenticated logout and clean SIGTERM exit.

See QA-REPORT.md for measurements, environment, evidence boundaries and manual checks. REQUIREMENTS-TRACEABILITY.md maps the SRS IDs to implementation and tests. Production certificate termination, physical-device accessibility and advisory freshness remain open.

## Batch 6 · M12 documentation and submission preparation

The recorded final server result was 38/38 in 12.20 seconds. Correction during Batch 7: the integration fixture connects to port 27017; the earlier claim that this suite ran against a temporary process on 27019 is not supported by that fixture. The client build passed with 35 modules transformed and `git diff --check` passed. Offline `npm audit --json` reported zero vulnerabilities for both server and client lockfiles. The result is limited to the npm cache’s advisory data because registry access was not used.

The demonstration seed created an isolated `haulbook_demo` database with one synthetic owner, two customers, five trips and three expenses. The screenshot capture script authenticated as that owner and wrote nine PNG captures under `docs/screenshots/`. The files include dashboard desktop and mobile, trips, trip details, pricing, customers, payments mobile, expenses and reports.

The repository was checked for ignored environment files, private-key and credential-bearing URI patterns, dependency trees, generated build output and relative documentation paths. No credentials or real customer data were found. Code0 activity records remain blank by design.

## Batch 7 · Smart Trip Assistant

Verified 17 December 2026. `npm --prefix server test` passed **50/50**, zero failures/skips, in 14.24 seconds. This retains the original 38 cases and adds seven unit/five integration cases. The existing index assertion now expects the 14th route-history index. The first sandboxed run could not reach MongoDB (EPERM); the permitted local-network rerun reached real MongoDB at 127.0.0.1:27017 using guarded random test databases. An initial full run found the obsolete 13-index expectation; after correcting it the full suite passed.

Coverage: offer below/exact cost, between cost/target, exact/above target; negative/invalid offers; signed half-basis-point rounding; empty/small history, odd/even medians, latest-100 bound, reverse route/load/status exclusion, owner isolation, validation, CSRF/Origin, supporting index without blocking sort; same-engine scenario results, read-only previews, explicit selection, stale trip/settings versions, recomputation and locked snapshots; missing estimates/distances, zero distance, collections/balances, general-expense exclusion and linked expense edit/delete.

`npm --prefix client run build` passed with 37 transformed modules. `git diff --check` passed. No packages or lockfiles changed in this batch.

`NODE_ENV=test node server/scripts/browser-qa.mjs` passed in headless macOS Chrome with a disposable profile and guarded synthetic database. Verified at 320, 360, 390, 430, 768, 1024, 1280 and 1440 pixels without horizontal page overflow. New checks include offer evaluation/retry, large currency, comparison, explicit B selection then restoration of A, ordinary snapshot save, below-cost confirmation cancellation, empty/small history and retry, stale-result invalidation and completed performance. Existing quotation, advance, interrupted-successful-payment refresh/recovery, final collection, expense edits/deletion, report reconciliation, cancellation, logout/login, second-owner isolation and keyboard More-menu checks passed again. Captured eight component screenshots at desktop 1280 and mobile 390 widths; extended capture height keeps fixed navigation outside each card crop. These are real browser renders, not mockups.

Reference values: 60 km, 12 km/L, ₹96/L, ₹3/km wear, three hours × ₹100, ₹100 extras => fuel ₹480, wear ₹180, time ₹300, cost ₹1,060, target ₹1,325, opening ₹1,500. Offer ₹1,200 => surplus ₹140 and 11.67% margin. Reducing additional travel from 30 to zero => cost ₹730, target ₹912.50, opening ₹1,050. Completed revenue ₹2,400 − recorded linked expenses ₹850 => ₹1,550 surplus; ₹1,500 collected leaves ₹900 due; 60 planned km gives ₹40/km.

Physical devices, screen readers and real-driver evaluation remain pending. Batch 7 did not repeat production deployment/TLS or dependency advisory checks. Genuine independent Code0 review remains pending; see BATCH-7-REPORT.md for exact review opportunities.

## Batch 8 · Driver-centric UI refinement

All **50/50** existing server tests passed (13.50 s; no failures or skips). The frontend production build passed with 37 modules and `git diff --check` passed. Server business logic and API contracts were not edited.

`BATCH8_PHASE=before NODE_ENV=test node server/scripts/browser-qa.mjs` captured the original screens before application edits. The corresponding `after` run passed the complete workflow and expanded coverage: eight widths (320–1440), open disclosures, labels, minimum control height, long routes/names, large currency, 200% text size and real 200% Chrome browser zoom, reduced-motion emulation, inline server validation, preserved drafts, duplicate-submit suppression and native confirmation dismissal/focus. Original payment uncertainty/recovery, quotation/scenario, expense/report and owner-isolation checks passed again. One harness reference cleared by the deliberate page reload was corrected before the final successful run.

Results, contrast values and known limitations: [Batch 8 report](BATCH-8-REPORT.md). Authentic images: [comparison gallery](screenshots/batch-8/README.md). Use `BATCH8_PHASE=after` for future verification; do not overwrite historical before captures. Chrome/MongoDB local permissions and free ports 4000/5173 are required. Full screen-reader, cross-browser, physical-device and real-driver usability evaluation remains pending.

## Batch 9 · Product presentation and release engineering

All **58/58** server tests passed locally (9.90 s, zero failures/skips), retaining the prior 50. New coverage: customer-safe message generation, INR/paise formatting, special characters and encoding, international phone syntax/fallback, quotation precedence across lifecycle states, missing/invalid amounts, authenticated owner isolation, read-only snapshot consistency, query rejection, production host/proxy validation and demo reset target guards.

Commands: `npm --prefix server test`, `npm --prefix client run build`, `git diff --check`, `node server/scripts/production-smoke.mjs`, and `BATCH9=1 NODE_ENV=test node server/scripts/browser-qa.mjs`.

The client build passed with 40 modules. The browser run passed landing → registration → login → dashboard → enquiry → quote save → sharing preview → actual clipboard copy → confirmation/agreed-fare preview → normal trip/payment workflow. It verifies manual selection fallback when clipboard writing fails, persistence after reload, private amount exclusion, URL round-trip encoding, section-link focus and signed-in dashboard access. Existing payment recovery, owner isolation, quotation/scenario safeguards, expenses/reports and eight widths (320/360/390/430/768/1024/1280/1440) passed again. No WhatsApp message was sent. Initial harness checks were corrected to wait for lazy-loaded images and for the reload to complete before reopening the preview.

Production smoke passed assigned port/wildcard host, assets/previews, hash entry, health/errors, security headers, bad Origin/CSRF rejection, secure HTTP-only cookie attributes, logout and SIGTERM. This is local HTTP header verification, not hosted TLS verification. CI YAML parsing and selected configuration assertions, fixed-local Mongo readiness and isolated offline lockfile installs passed. Docker/actionlint were unavailable; no GitHub-hosted job ran. Offline installation does not establish current advisory status. See BATCH-9-REPORT.md for evidence and remaining release checks.
