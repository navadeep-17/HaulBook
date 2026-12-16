# HaulBook — Software Requirements Specification (SRS v1.0)

SOFTWARE REQUIREMENTS SPECIFICATION

Independent goods-vehicle driver business management dashboard

| Document control | Details |
| --- | --- |
| Version | 1.0 — proposed baseline |
| Date | 16 December 2026 |
| Prepared for | Frigga Cloud Labs \| Software Developer Intern assessment |
| Prepared by | Thota Navadeep |
| Status | Draft for stakeholder validation; not an implementation report |
| Technology constraint | MongoDB, Express.js, React.js and Node.js (JavaScript) |

## Purpose

Define a small, complete and testable full-stack product that supports the daily operations and business decisions of an independent goods-vehicle owner-driver. This document is the requirements baseline for the Software Design Document (SDD), UI/UX specification, implementation and testing.

## Document map

| Section | Coverage |
| --- | --- |
| 1–2 | Product context, boundaries and user workflows |
| 3–5 | Account, customers, trips, pricing and financial requirements |
| 6–7 | Dashboard, vehicle, reporting and non-functional requirements |
| 8 | Business rules, verification and release acceptance |

Source: technical assessment email provided by the applicant and the agreed HaulBook planning discussion. Driver requirements remain hypotheses until confirmed by a real user; no interviews, Code0 activities or implementation tests are claimed as completed.

# 1  Product context and scope

## 1.1 Problem statement

Independent goods-vehicle owner-drivers may receive bookings by phone and WhatsApp and maintain trip, payment, expense and vehicle information separately. Fragmented records can make quotations inconsistent, payments difficult to reconcile and business performance hard to assess.

## 1.2 Goals and target user

- Support the complete enquiry-to-collection workflow for one driver and one vehicle per account.
- Provide transparent cost-based quotations, customer history and reliable outstanding balance calculations.
- Make essential business tasks usable on a smartphone, with a desktop layout for reporting.
- Demonstrate professional planning, MERN implementation, error handling, testing and documented Code0 use.

## 1.3 Scope and priorities

| Priority | Commitment |
| --- | --- |
| P0 — release gate | Authentication; customers; trips and lifecycle; cost-based pricing; payments and dues; expenses; vehicle/pricing settings; dashboard and basic reports; testing and documentation. |
| P1 — if P0 stable | Route history; repeat-trip duplication; schedule conflict warnings; maintenance/document reminders; WhatsApp sharing and optional paste parser. |
| P2 — excluded | Multiple vehicles per account, marketplace, live GPS, paid map/distance API, payment processing, WhatsApp Business API, offline synchronization, multilingual UI, PWA and PDF/CSV export. |

## 1.4 Assumptions and validation

One owner-driver is the only account role. English is the initial interface; INR is the only currency. Distances, costs and dates are entered manually. No actual market-rate feed is assumed. Confirm with a driver: booking channels, quotation method, empty return frequency, delayed payments, recordkeeping, preferred language and priority features. Record findings and revise this baseline if needed.

# 2  User workflows

## 2.1 Actors

Owner-driver: manages own customer, trip, payment, expense and vehicle records. No administrator, customer portal or fleet dispatcher is in scope. The application is responsible for validation, calculations and access control.

## 2.2 Core use cases

| Use case | Workflow and result |
| --- | --- |
| UC-01 • Set up | Register → sign in → enter vehicle and cost settings. The account is ready to create quotes. |
| UC-02 • Quote & confirm | Choose/create customer → create enquiry → enter trip inputs → calculate quote → negotiate → record agreed price and confirm. |
| UC-03 • Execute trip | Open confirmed trip → mark in progress → record expenses → complete. Completed trip contributes revenue. |
| UC-04 • Collect payment | Open confirmed, active or completed trip → record advance or payment → view remaining balance. Completed unpaid amount appears in dues. |
| UC-05 • Review business | Open dashboard → choose month → inspect collections, expenses, revenue, dues and recent activity. |
| UC-06 • Cancel booking | Open enquiry or confirmed trip → cancel if no recorded payments. Otherwise refuse cancellation with an explanatory message. |

## 2.3 State model

Trip: Enquiry → Confirmed → In progress → Completed. Enquiry and Confirmed may also transition to Cancelled. Completed and Cancelled are terminal in P0. Payment state is separate: Unpaid → Partially paid → Fully paid, derived from recorded payments.

## 2.4 Exceptions

- If a customer already exists, select that customer instead of creating a duplicate.
- If quote settings are incomplete, show which values are missing; permit manual agreed pricing after validation.
- If a request fails, keep unsaved form input where possible and show a retry option; avoid claiming success before the server confirms it.

# 3  Accounts, customers and trips

Functional requirements use stable IDs. P0 is required for the assessment; P1 is conditional. All acceptance criteria describe expected behaviour, not executed results.

| ID / priority | Functional requirement | Acceptance criteria |
| --- | --- | --- |
| FR-001 / P0 | Register, log in and log out using an account identifier and password. | Valid credentials create an authenticated session; invalid credentials fail without exposing password data; logout invalidates the session. |
| FR-002 / P0 | Keep business data isolated by authenticated owner. | Unauthenticated access fails; a second account cannot read or modify another owner’s records, even with a known identifier. |
| FR-003 / P0 | Create, edit, list and search customers by name or phone; show contact and notes. | Valid records persist; duplicate normalized phone within an account is rejected; search returns matching customers. |
| FR-004 / P0 | Create and edit enquiries with customer, pickup/drop, schedule, goods, distance, return distance and notes. | Required values and non-negative distances are checked; invalid customer or date rejected; saved trip reappears after reload. |
| FR-005 / P0 | Confirm, start, complete or cancel a trip according to the state model. | Confirmation requires a positive agreed price; allowed changes succeed; invalid transitions return an error; completion timestamp is recorded. |
| FR-006 / P0 | List and view trips; filter by status, customer and scheduled date; search route text. | Combined filters return only matching owner records; empty results show a clear empty state. |
| FR-007 / P0 | Protect historical records; allow deletion only of an enquiry without linked financial records. | Deletion of completed, confirmed, active or cancelled trips is rejected; customers with trip history cannot be hard-deleted. |
| FR-008 / P1 | Duplicate a prior trip as a new enquiry and warn of overlapping scheduled intervals. | New enquiry has no payment or completion history; overlapping confirmed/active trips warn when planned start and end are available. |

# 4  Pricing assistant

| ID / priority | Functional requirement | Acceptance criteria |
| --- | --- | --- |
| FR-009 / P0 | Maintain editable vehicle and price settings: mileage, diesel cost, wear/km, time rate, fixed allocation, margin and buffer. | Mileage > 0; costs >= 0; margin from 0 to <100%; buffer >= 0. Invalid settings are rejected. |
| FR-010 / P0 | Calculate a cost breakdown, estimated break-even, target selling price and opening quote. | Same valid inputs produce same results; extra distance, all else equal, increases or preserves cost; zero mileage is rejected. |
| FR-011 / P0 | Save quotation inputs, settings snapshot and results with an enquiry; allow manual agreed price. | Historical quote stays unchanged after settings edit; agreed price below estimated break-even triggers a warning, not a block. |
| FR-012 / P1 | Compare historical agreed prices for the same normalized directional route and comparable load category. | Display count, min, median, max and last agreed price from completed trips; no history shows fallback; small samples are labelled. |
| FR-013 / P1 | Share a user-reviewed quote via WhatsApp; optionally extract phone and map links from pasted text. | Prefilled message opens for manual sending; parser does not send messages, guess distance or treat ambiguous locations as confirmed. |

## 4.1 Calculation specification

D = loaded distance + additional travel (including empty return). Fuel = D ÷ mileage × diesel price. Wear = D × wear rate. Time = estimated hours × owner time rate. Cost = fuel + wear + time + fixed allocation + toll/loading/other extras. Target = cost ÷ (1 − margin fraction). Opening quote = target × (1 + negotiation buffer), rounded upward to the next INR 50 increment (exact multiples remain unchanged).

Illustrative test: D = 60 km; mileage = 12 km/L; diesel = INR 96/L; wear = INR 3/km; time = INR 300; fixed/extra = INR 100. Cost = INR 1,060; target at 20% margin = INR 1,325; opening with 10% buffer = INR 1,500. Estimates are not market rates or guaranteed profit.

# 5  Payments and expenses

| ID / priority | Functional requirement | Acceptance criteria |
| --- | --- | --- |
| FR-014 / P0 | Record individual payments against confirmed, active or completed trips with amount, mode and receipt date. | Positive payment up to remaining agreed amount is accepted; invalid amount or trip is rejected; advances are supported. |
| FR-015 / P0 | Derive payment status and outstanding balance from valid recorded payments. | For agreed INR 2,400 and payments of INR 1,000 and 500, balance is INR 900 and status is Partially paid. |
| FR-016 / P0 | Enforce payment consistency on repeated or simultaneous submissions. | Reusing the same submission key cannot add a second payment; concurrent payments cannot exceed agreed price. |
| FR-017 / P0 | Show completed unpaid/partially paid trips, grouped by customer, with remaining amounts and payment history. | Fully paid and cancelled trips are excluded from completed dues; sums match underlying balances. |
| FR-018 / P0 | Record, list, edit and delete expenses with category, amount, date and optional trip association. | Reject non-positive amount, invalid category/date or foreign trip; valid changes are reflected in totals without duplication. |
| FR-019 / P0 | Support general expenses without a trip and trip-specific expenses linked to one trip. | A general fuel expense and a linked toll each count once in business expenses; only linked expense contributes to trip-specific cost. |

## 5.1 Financial safeguards

- Store monetary amounts in integer paise; display INR with appropriate rounding. Payment values are independent of estimates.
- Lock agreed price once confirmed; payment records are append-only in P0. A booking with recorded payments cannot be cancelled. Refunds, reversals and financial corrections to payments are documented limitations, not silently simulated.
- Track cash, UPI and bank transfer as recorded payment modes only. Never collect payment credentials or process funds.

# 6  Dashboard, vehicle and reporting

| ID / priority | Functional requirement | Acceptance criteria |
| --- | --- | --- |
| FR-020 / P0 | Display business summary with selected calendar month, revenue, collections, expenses, recorded operating surplus, cash surplus and completed trip count. | Totals match source records using the metric definitions below; empty account shows zero, not an error. |
| FR-021 / P0 | Display outstanding completed-trip dues, upcoming confirmed trips and recent activity; provide quick actions. | Upcoming list is ordered by schedule; outstanding dues are clearly labelled as current (all dates), separate from monthly figures. |
| FR-022 / P0 | Maintain one vehicle profile, model, registration (optional), mileage and pricing settings. | Only owner can edit profile; valid values persist and feed future quotations. |
| FR-023 / P0 | Show monthly financial trends, expense categories and top customers/routes by completed-trip revenue. | Selected-month reports reconcile to summary figures; route aggregation preserves pickup-to-drop direction; no-data states are handled. |
| FR-024 / P1 | Record service dates and document expiry dates; show upcoming reminders within 30 days and overdue items. | Correct date-based status displayed; no external notification or legal compliance guarantee implied. |

## 6.1 Reporting definitions

| Metric | Meaning / time basis |
| --- | --- |
| Trip revenue | Sum of agreed prices for trips completed in selected month; exclude other statuses. |
| Collections | Sum of payments received in month, including advances and payments for older trips. |
| Expenses | Sum of recorded expense amounts by expense date in month; count each once. |
| Operating surplus | Revenue minus recorded expenses in month; not audited accounting profit. |
| Cash surplus | Collections minus recorded expenses in month (assumed cash outflows). |
| Current dues | Sum of agreed price less payments for completed trips across all dates. |

Calendar months and displayed schedules use Asia/Kolkata; timestamps should be unambiguous when persisted. Monthly boundary tests must cover the first and last moments of a month.

# 7  Non-functional requirements

| ID | Requirement | Verification / target |
| --- | --- | --- |
| NFR-001 | Technology: JavaScript; React, Node.js, Express and MongoDB. Plain CSS, native Fetch and official MongoDB driver; no extra application framework or external service required. | Inspect dependencies and run setup on documented environment. Build tooling (Vite), Git and Code0 are allowed. |
| NFR-002 | Usability: mobile-first, simple terminology, primary actions readily available. | Complete core workflow at 360 px viewport and desktop without horizontal page overflow. |
| NFR-003 | Accessibility: labelled inputs, visible focus, keyboard access, text for errors/status, readable contrast. | Manual keyboard and form review; target WCAG AA contrast for normal text (4.5:1). |
| NFR-004 | Security: password hashing with per-user salt, secure session tokens, expiry and logout; owner-scoped APIs; no secrets in repo. | Test auth, isolation, expiry and invalid input; cookie security and CSRF protection for state-changing requests; HTTPS in production. |
| NFR-005 | Reliability: server validates inputs and maintains consistent financial data; errors do not expose internals. | Test invalid IDs, database failure, repeat requests and concurrency; return meaningful 4xx/5xx responses. |
| NFR-006 | Performance: responsive pages and reasonable data retrieval for a single-driver workload. | Target dashboard API within 1 second locally on 1,000 seeded trips under normal conditions; measure and report actual result. |
| NFR-007 | Maintainability: modular backend services and reusable UI components; readable naming; environment-based config. | Code review; separate pricing, lifecycle, payment and reporting rules from request handlers. |
| NFR-008 | Privacy: use synthetic demo data; minimize customer contact data; do not publish actual driver/customer records. | Review seeds, screenshots, logs and Git history before making repository public. |

## 7.1 Development constraints

Use Code0 VS Code extension for 3–5 genuine development activities. Record the task, contribution, modifications, independent verification and outcome. Node built-in test runner is the initial test tool; avoid unnecessary dependencies. No actual activity is claimed until performed.

# 8  Verification and release acceptance

## 8.1 Traceability and minimum test set

| Test ID | Requirements | Verification scenario |
| --- | --- | --- |
| TC-001 | FR-001–002; NFR-004 | Register/login/logout; invalid credentials; owner isolation and session expiry. |
| TC-002 | FR-003–004, FR-006–007 | Customer duplicate; trip CRUD, filters, invalid inputs; protected deletion. |
| TC-003 | FR-005 | Valid state progression, rejected skip and cancellation with payments. |
| TC-004 | FR-009–011 | Hand-calculated quote; zero mileage; margin limits; historical snapshot; below-cost warning. |
| TC-005 | FR-014–017 | Advance, partial/full payment, overpayment, duplicate and simultaneous requests; dues reconciliation. |
| TC-006 | FR-018–019 | General and trip-linked expense totals; invalid amounts; edit/delete effects. |
| TC-007 | FR-020–023 | Empty dashboard, month boundaries, revenue vs collections, report sums and vehicle persistence. |
| TC-008 | NFR-001–008 | Fresh install, mobile/desktop workflow, keyboard usability, security and error paths; local performance sample. |
| TC-009 | FR-008, FR-012–013, FR-024 | Conditional: duplication, overlap warning, route history, sharing/parser and reminders. |

## 8.2 Definition of done

- P0 features work together from registration through completed trip, partial payment and dashboard update. All applicable P0 tests pass; document any unresolved issue and its impact.
- Public GitHub repository includes setup/run instructions, features, stack, architecture, screenshots or demo, known limitations and 3–5 verified Code0 activity records. No secrets or real customer data.
- Developer can explain key calculations, state transitions, storage choices, authentication and validation. P1 features only enter the release after testing.

## 8.3 Open decisions

Validate workflow with a real driver; confirm vehicle cost inputs, preferred language, cancellation/refund needs and registration identifier. SDD will specify schemas, atomic payment strategy, API contracts and folder structure; UI/UX will define screens. Changes must update requirement IDs and corresponding tests.
