# HaulBook requirements traceability

Baseline: SRS v1, SDD v1, UI/UX v1 and approved DECISIONS. The milestone order is recorded in SDD §12 and the approved roadmap in the project conversation. M11 verifies the P0 release candidate. Paths below use server/src/services and client/src/pages for service and page names. Test names refer to server/tests/{integration,unit}/*.test.js unless a script is named.

| ID | Required behaviour | Implementation | Verification and associated test | Status / remaining limit |
|---|---|---|---|---|
| FR-001 | Register, login, restore, logout and revoke | auth, Account, AuthContext | auth; browser-qa sign out and re-login | Verified locally |
| FR-002 | Owner-scoped records and summaries | middleware/auth, repositories/operations, reporting | customers, trips, payments, expenses, reporting; second browser account | Verified for tested endpoints |
| FR-003 | Customer CRUD except deletion, normalized unique phone, search | customers, Customers | customers integration; inline creation in Chrome | Verified |
| FR-004 | Customer-linked enquiry, IST schedule, goods, route, distance, persistence | trips, Trips | trips integration and browser-qa | Verified |
| FR-005 | Valid transitions, positive agreed price, server completion time | trips | lifecycle matrix, trips, payment/cancel race, browser cancellation | Verified |
| FR-006 | Combined owner filters, deterministic listing, empty state | trips.list, Trips | trips integration, browser trip list | Implemented; manual usability of all filter combinations pending |
| FR-007 | Eligible enquiry deletion, historical records protected | trips.remove, operations routes | trips integration, customer router inspection | Verified |
| FR-008 | Duplicate trips and warn on overlap | P1 | TC-009 conditional | Deferred |
| FR-009 | Validated mileage, costs, margin, buffer | pricing, vehicle, Pricing | pricing and vehicle; browser settings | Verified |
| FR-010 | Deterministic cost, break-even, margin target and opening | pricing | pricing unit reference, exact multiple and unsafe input checks | Verified for fixtures |
| FR-011 | Server-recomputed snapshot, historical rates, manual and below-cost agreement | quotes, trips, Pricing | quotes and trips integration | Verified |
| FR-012 / STA-02 | Historical directional route + load comparison | assistant service, route-history repository, TripInsights | assistant integration medians/exclusions/isolation/index; browser history/retry | Verified locally; latest 100-trip sample, not prediction |
| FR-013 / M14 | Customer quotation preview/copy/manual WhatsApp sharing | quotation-sharing service, QuotationShare | sharing unit/integration; browser clipboard and agreed-fare checks | Sharing verified locally; booking-text parser deferred |
| FR-014 | Advance, partial and full receipts on eligible trips | payments, Payments | payments integration and browser-qa | Verified |
| FR-015 | Independent trip and payment status, derived balance | payments.balances, TripDetails | payments and reporting fixtures | Verified |
| FR-016 | Atomic duplicate and overpayment protection | repositories/payments, services/payments | real MongoDB concurrent tests; lost-response browser refresh | Verified; closed-tab recovery requires receipt review |
| FR-017 | All-date completed dues grouped by customer, history | repositories/payments, Payments | payments, reporting, browser outstanding balance | Verified |
| FR-018 | Expense add/edit/list/delete and validation | expenses, Expenses | expenses integration, browser edit/delete | Verified |
| FR-019 | General or linked expenses, counted once | expenses, reporting | expenses and reporting integration | Verified |
| FR-020 | Selected-month revenue, receipts, actual costs, both surpluses, count | reporting, Home | reporting and browser reconciliation | Verified |
| FR-021 | Current dues, upcoming trips, bounded activity, quick actions | repositories/reporting, Home, QuickActions | reporting, browser navigation | Verified |
| FR-022 | One owner vehicle and versioned settings | vehicle, Pricing | vehicle integration | Verified |
| FR-023 | Daily series, category shares and ranked customers/directional routes | reporting, Reports | reporting, leap February and Chrome table | Verified |
| FR-024 | Document and service reminders | P1 | TC-009 conditional | Deferred |
| NFR-001 | Approved stack and reproducible tooling | package manifests, lockfiles, native Fetch | isolated offline npm ci and Vite build | Verified on local macOS runtime |
| NFR-002 | Mobile-first workflows and reachable actions | Layout, responsive CSS, pages | browser-qa width sweep and booking workflow | Partially verified; driver evaluation pending |
| NFR-003 | Keyboard, labels, focus, status feedback, contrast | Layout, FormField, operations forms, States, Reports | Chrome keyboard menu, source and colour review | Partially verified; assistive technology and platform dialogs pending |
| NFR-004 | Passwords, secure expiring sessions, owner isolation, CSRF, HTTPS | auth, middleware, configs, app | auth, data isolation tests, production-smoke | Local checks passed; deployed TLS chain unverified |
| NFR-005 | Server validation, consistency and safe recoverable errors | validators, errors, domain services, api | foundation, hardening, auth, trips, payments; browser recovery | Verified for covered scenarios; read models use separate reads |
| NFR-006 | Responsive dashboard at 1,000 trips under one second locally | repositories/reporting, indexes | scripts/performance.js; QA-REPORT measurements | Local target met |
| NFR-007 | Modular backend, reusable UI, configuration | routes/controllers/services/repositories, client components | source review, clean install, regression/build | Implemented; some page modules combine multiple forms |
| NFR-008 | Synthetic demo/test data, private values excluded | tests/fixtures, .gitignore, sanitized logs | Git path inspection and signature scan | Partially verified; public-release human privacy review pending |

TC-001 through TC-007 map to the functional rows above. TC-008 spans the NFR rows and the production and browser scripts. P2 multi-vehicle, marketplace, GPS/maps, external payments/messaging, offline sync, multilingual UI, PWA and exports are out of scope. Driver interviews, physical usability testing and genuine Code0 evidence remain unverified here. Submission packaging belongs to M12.

| Extension ID | Implementation | Verification |
| --- | --- | --- |
| STA-01 | services/assistant.evaluateOffer/evaluate; TripInsights OfferEvaluator | Seven assistant unit tests include price boundaries, validation, signed rounding and performance; integration read-only/version/security tests; Chrome ₹1,200 example and retry |
| STA-03 | services/assistant.compare, quotes.saveQuote selectScenario; ScenarioComparison | Same engine outputs, unchanged records before selection, stale write guards, immutable confirmed snapshot; Chrome selection and original save regression |
| STA-04 | services/performance, trip GET, TripPerformance | Missing/zero distance and estimate unit tests; expense edit/delete, general-expense exclusion and collections integration; Chrome ₹2,400 − ₹850 example |

Scope and definitions: [approved extension](SMART-TRIP-ASSISTANT.md). Original requirements remain intact except the explicitly documented optional scenario selection extension to the enquiry quote-save contract.

| Release milestone | Implementation | Verification / limit |
| --- | --- | --- |
| M13 | Landing.jsx, landing.css, authentic public previews, App hash entry | Registration/session navigation and eight-width browser run; physical devices pending |
| M15 | .github/workflows/ci.yml, wait-for-test-mongo.mjs | Local YAML/step checks, lockfile installs, readiness, 58 tests and build; hosted CI pending |
| M16 | settings host/proxy validation, server binding, demo-safety, DEPLOYMENT | Release unit tests and expanded production smoke pass; hosted TLS/proxy/backup checks pending |
