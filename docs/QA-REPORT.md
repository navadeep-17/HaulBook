# M11 release candidate QA

All 37 prior server tests and one additional input-validation regression passed. Production build transformed 35 modules. Browser, benchmark and startup scripts exercise the actual application entry points separately from the Node test count. Commands assume the repository root.

## Corrections

| Priority | Finding and cause | Correction | Evidence |
| --- | --- | --- | --- |
| High | Production Express exposed only API routes. A fresh browser could not load the application from the documented same origin. | Serve client/dist in production after routing API requests. Add production CSP and HSTS. | production-smoke.mjs fetched the HTML, hashed JS, health and structured unknown API response. |
| High | An ambiguous payment response followed by refresh lost the mounted form's retry UUID. | Keep the opaque UUID for this trip in same-tab sessionStorage, compare with server history, and require acknowledgment of a recovered receipt. | browser-qa.mjs discarded a successful advance response, refreshed, acknowledged the server receipt and reconciled the final ledger. Existing MongoDB concurrency tests remained green. |
| Medium | Switching back to a tab set the entire signed-in app to loading, discarding form state. | Validate the session in the background. Remount the authenticated subtree if identity changes. | Browser verified a customer draft through a visibility change, then logout, re-login and second-account isolation. |
| Medium | Mobile navigation used multiple rows of links in place of the approved Home, Trips, Dues and More menu. | Use a native disclosure and a skip link, with focus and current destination indicated. | Eight-width sweep and physical-key events in Chrome via DevTools protocol. |
| Low | Pagination parsing coerced non-string inputs through a regular expression. | Validate the scalar type before numeric conversion. | unit/hardening.test.js exercises arrays, objects and numbers. |
| Low | Network errors could surface browser parsing text or leave a request waiting indefinitely. Shared forms relied only on the render-time busy flag. | Central API error messages and 30-second default timeout, synchronous submission guard, form error association and field focus where names match. | Browser report failure and retry, interrupted-payment reconciliation, build and ongoing input validation tests. |

## Security, integrity and recovery

Reviewed async scrypt with per-user salts, generic credential errors, hashed opaque session tokens, server expiry and revocation, Secure/HttpOnly/SameSite settings, exact Origin and session CSRF, bounded authentication throttling, 64 KB JSON parsing, field allowlists, primitive query construction, escaped searches, and owner predicates. Logs contain request ID, method, route template, duration and status. No CORS grant is configured. Existing auth tests cover foreign/missing Origin, wrong CSRF, expired sessions, invalid passwords and logout. Foundation tests exercise malformed/oversized JSON, 404 and simulated database unavailability. Trip, customer, vehicle, payment, expense and reporting tests cover ownership, duplicate records, invalid states, concurrent payments, stale versions and financial reconciliation.

Ordinary client reads refresh on navigation. Payment writes use atomic predicates and replay classification. Duplicate form submissions are disabled while pending. Recovery after tab closure or unavailable browser storage requires checking trip receipts before recording another payment. Expense submissions lack durable idempotency in the approved API. After a lost expense response, inspect expense history before entering it again.

The ignored server/.env, dependency trees and build output were checked with git check-ignore. Git path history showed only the environment example among environment/key filenames. A project-source signature scan found no matching private-key blocks, credential-bearing MongoDB URIs or AWS access-key patterns. These checks give limited pattern and filename coverage. Final historical content, screenshots and personal-data review remains a release task. No existing dependency advisory report was found. The offline install used both lockfiles and npm's existing cache. The optional fsevents install-script policy warning did not prevent building. A current registry advisory assessment remains outstanding.

## Performance

Run `NODE_ENV=test node server/scripts/performance.js` with local MongoDB on port 27017. The existing fixture creates and cleans a random guarded test database. Data includes 100 customers, 1,000 trips across five states, 1,336 receipts in two months, 334 expenses split between general and linked, and several directional routes. Each measurement includes session checking, HTTP transfer and JSON decoding via native Fetch. Each endpoint received three warmups and 20 sequential measured requests. Median averages the middle pair and p95 uses the nearest rank.

| Endpoint | Median ms | p95 ms |
| --- | ---: | ---: |
| Dashboard summary | 7.02 | 9.20 |
| Monthly report | 6.86 | 7.79 |
| Trip listing | 4.12 | 4.73 |
| Customer search | 1.79 | 2.32 |
| Outstanding dues | 4.22 | 4.92 |
| Expense listing | 1.56 | 1.86 |

Environment: Darwin 27.2.0 arm64, Node 26.15.0, npm 11.21.3, MongoDB 8.0.40, loopback, one synthetic owner. NFR-006 targets a local dashboard response within 1,000 ms. The measured dashboard p95 was 9.20 ms. This sample measures a warm single-client workload.

Explain executionStats on representative owner/date predicates found userId_1_status_1_completedAt_1 (334 documents examined), userId_1_payments.paidAt_1 (668), userId_1_name_1 (100) and userId_1_expenseAt_1 (334). These are predicate plans, not full aggregation execution profiles. Lists have capped pagination. Known scaling costs include substring searches over an owner's records, recent payment activity unwinding owner receipts, and dues grouping all outstanding trips before paging customer groups. One customer with a very large unpaid history could eventually stress MongoDB document limits. The release workload gave no measured reason to add an index.

## Browser and accessibility

Run `NODE_ENV=test node server/scripts/browser-qa.mjs` from the root on macOS with Chrome installed in /Applications, local MongoDB and ports 4000 and 5173 available. Tests use a temporary Chrome profile. Browser flows included registration, login, vehicle setup, customer, enquiry, quotation, confirmation, interrupted advance/refresh, trip start, three expenses, completion, partial payment, dues, final payment, dashboard and reports, expense edit/delete, logout, re-login and persistence. A second owner received an empty dashboard and could not open the first owner's trip. A separate enquiry was cancelled. Tests suppressed the native destructive confirmation during the automated workflow.

Login, register, home, customers, customer detail, trips, enquiry form, trip detail, pricing, vehicle, payments/dues, expenses, reports and unknown page were checked for horizontal page overflow at 320, 360, 390, 430, 768, 1024, 1280 and 1440 CSS pixels. Long customer and route labels were exercised. A DOM-only large-value and enlarged-root-text stress check fit at 320px. CSS-pixel checks do not measure every possible overlap, browser zoom mode or on-screen keyboard. Numerical chart values have a table alternative. Auth errors use linked descriptions, shared forms announce errors, state changes use text and the mobile menu supports Enter, Tab and visible focus. No required workflow depends on animation.

Calculated normal text contrast ratios: main text on white 15.49, secondary text on background 7.05, white on primary 6.70, error on error background 5.30 and success on success background 6.49. Sampled pairs exceed 4.5:1. Review with a screen reader, physical mobile keyboard, true browser zoom, focus restoration after all conditional forms and native dialog cancellation. Full WCAG 2.2 AA conformance is unverified.

## Deviations and residual work

Approved DECISIONS supersede draft email, rate bounds and optional receipt fields. Browser-native confirmations and inline forms implement the underlying workflows; custom dialog layouts, uniform dirty-form prompts and field-by-field error mapping across every business form remain partial UI/UX matches. Owner-driver usability evidence and Code0 activities remain outstanding. Reconciliation is based on separate reads. The release uses a single-process limiter and a loopback listener behind HTTPS termination. See DEPLOYMENT.md for the runtime and production checks.
