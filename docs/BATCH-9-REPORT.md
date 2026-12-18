# Batch 9 · Product presentation and release engineering

## Implemented

**M13:** Public teal/slate landing with requested heading, header navigation, registration action, six features, five workflow steps, authentic desktop/mobile previews, GitHub link and developer attribution. Signed-in owners can open the dashboard. Existing protected routes and session behavior remain.

**M14:** Trip-level quotation preview, clipboard copy with manual selection fallback and explicit encoded WhatsApp link. Persisted actual quote takes precedence over the enquiry estimate; confirmed/in-progress/completed messages clearly use the agreed fare. Internal costs, margin, buffer, historical prices, IDs and authentication details are excluded. International phone syntax is checked; unsafe/missing numbers use recipient selection. No messaging service, credentials or automatic sending was introduced.

**M15:** Push/PR-to-main GitHub Actions workflow, read-only contents permission, credential-free checkout, Node 26, lockfile installs, disposable MongoDB 8.0, health/readiness gates, existing guarded database fixtures, full server tests, frontend build and diff check. Local validation passed; hosted execution is pending.

**M16:** Host-assigned port and configurable listener, explicit proxy IP/CIDR trust, unchanged secure cookies/Origin/CSRF, single-origin static serving, expanded production smoke, stricter local-only demo reset and reproducible hosted MongoDB/HTTPS instructions. No infrastructure was provisioned.

## Verification

| Check | Result |
| --- | --- |
| `npm --prefix server test` | 58/58 pass, 0 failed/skipped, original 50 retained; 9.90 s recorded run |
| `npm --prefix client run build` | Pass, 40 modules |
| `git diff --check` | Pass |
| `node server/scripts/production-smoke.mjs` | Pass: assigned port, wildcard host, static assets/previews, hash entry, health/errors, headers, Origin, CSRF, cookie attributes, logout, SIGTERM |
| `BATCH9=1 NODE_ENV=test node server/scripts/browser-qa.mjs` | Pass: full landing-to-collection workflow, real clipboard copy and fallback, agreed-fare consistency, original recovery/isolation checks; all eight established widths |
| CI local checks | YAML parsing and configuration assertions, readiness and isolated offline npm ci for both lockfiles passed |
| Hosted CI / live HTTPS | Not executed; not claimed |

Browser widths: 320, 360, 390, 430, 768, 1024, 1280 and 1440 pixels. No WhatsApp message was sent. [Screenshot inventory](screenshots/batch-9/README.md) includes landing desktop/mobile, both quotation message types and 38 page captures. The page screenshots contain synthetic records. Lazy-image and reload waits were corrected in the test harness before its final successful run.

## Batch-specific file inventory

Prior uncommitted Batches 3–8 work is preserved; the full working-tree diff includes that earlier work. This batch adds or updates:

- Presentation: `client/index.html`, `client/src/App.jsx`, `client/src/pages/{Landing,Account,Trips}.jsx`, `client/src/components/QuotationShare.jsx`, `client/src/styles/landing.css`, `client/public/previews/*.png`.
- Sharing: `server/src/services/quotation-sharing.js`, `server/src/routes/operations.js`, `server/tests/{unit,integration}/sharing.test.js`.
- Release configuration: `.github/workflows/ci.yml`, `server/.env.example`, `server/src/{app,server}.js`, `server/src/config/settings.js`, `server/src/utils/demo-safety.js`, `server/tests/unit/release.test.js`.
- Verification and seed: `server/scripts/{wait-for-test-mongo.mjs,production-smoke.mjs,browser-qa.mjs,demo-seed.mjs}`. Seed receipts now use UUID request keys and include known journey distance fields.
- Documentation: `README.md`, `docs/{UI-REFINEMENT,DEMO,DEPLOYMENT,TEST-PLAN,DECISIONS,REQUIREMENTS-TRACEABILITY,SUBMISSION-CHECKLIST,API,BATCH-9-REPORT}.md`, screenshot gallery/readme and authentic PNG captures.

No application dependencies or lockfiles were added/changed for Batch 9. The MongoDB/Express/React/Node JavaScript and plain CSS stack is preserved. Pricing formulas, atomic payment operations and historical snapshot rules are unchanged.

## Deployment and remaining release work

Follow [DEPLOYMENT.md](DEPLOYMENT.md): install both lockfiles, build the client, inject production database/origin/host/port configuration, then run `npm --prefix server start` behind HTTPS. The guide specifies safe Atlas/network/proxy configuration, health checks, shutdown and data isolation.

Still required: observe the first hosted CI run after an authorized publication; choose/provision a host separately; verify actual TLS/cookie transport, proxy client-IP behavior, monitoring and backup restoration. Docker/actionlint were not available locally, so the hosted job itself has not been reproduced. Perform a current registry advisory review, physical-device/screen-reader checks and genuine Code0-assisted independent review. Booking-text parsing, trip duplication and reminders remain deferred. No Code0 activity was fabricated; no commit, push, account creation, paid infrastructure or live deployment occurred.
