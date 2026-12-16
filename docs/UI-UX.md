# HaulBook — UI/UX Design Specification (v1.0)

Based on [SRS v1.0](SRS.md) and [SDD v1.0](SDD.md). All wireframes and example records are illustrative.

## 01  Product experience & document control

HaulBook — UI/UX Design Specification v1.0 | Independent goods-vehicle owner-driver business management dashboard.

| Document control | Details |
| --- | --- |
| Version / date | 1.0 — proposed baseline \| 16 December 2026 |
| Prepared by | Thota Navadeep |
| Prepared for | Frigga Cloud Labs — Software Developer Intern assessment |
| Source documents | SRS v1.0 and SDD v1.0, 16 December 2026 |
| Status | Draft for stakeholder validation and implementation |
| Technology | React, plain CSS, native Fetch, Node.js/Express and MongoDB; Vite build tooling only |

### Design goal

Give one owner-driver a reliable, simple place to quote jobs, track trips, record payments and expenses, and understand business performance. Design for quick use while safely parked, not while driving. Desktop supports review and reporting; mobile supports daily entry.

### Primary persona (hypothesis, not research findings)

Independent goods-vehicle owner-driver, one vehicle and one account. May receive requests by phone or WhatsApp, negotiate prices and collect money later. Likely prefers concise language, large controls and minimal typing. Confirm actual needs, device, preferred language and terminology with a driver before finalizing.

### Scope and reading guide

| Pages | Coverage |
| --- | --- |
| 02–03 | Visual system, navigation and shared interaction rules |
| 04–13 | Auth, dashboard, trips, pricing, customers, payments, expenses, vehicle, reports |
| 14–15 | Error states, accessibility, conditional P1, traceability and release checks |

P0 is the release commitment. P1 appears only if implemented and tested; P2 is excluded. All amounts and data in sketches are independent synthetic examples; they do not describe one shared dataset. Wireframes are schematic, not screenshots or finished UI; they describe hierarchy and behavior. The SRS defines scope and the SDD defines contracts; this specification does not expand either.

## 02  Design system

A restrained, legible light theme with strong action hierarchy. No CSS, icon, chart or component framework is required.

| Token / role | Specification |
| --- | --- |
| Background / surface | --bg #F4F7FB; --surface #FFFFFF |
| Text / secondary | --text #14253A; --muted #475569 |
| Primary / hover | --primary #1D4ED8; --primary-hover #1E40AF; white text |
| Border / focus | --border #CBD5E1; --focus #1D4ED8, 3px outline + 2px offset |
| Success | Text #166534 on #DCFCE7; label e.g. Fully paid |
| Warning | Text #92400E on #FEF3C7; label e.g. Partial |
| Error | Text #B91C1C on #FEE2E2; label e.g. Cancelled |
| Neutral status | Text #334155 on #E2E8F0; label e.g. Enquiry |
| Typography | System sans-serif; H1 28/34 desktop, 24/30 mobile; H2 20/26; body 16/24; small 14/20; KPI 28/34; tabular figures |
| Spacing / shape | 4, 8, 12, 16, 24, 32px; cards 12px radius, inputs 8px; subtle border; 44px minimum touch target |
| Layout | <768px mobile; 768–1023px tablet; >=1024px desktop with 224px sidebar; content max 1440px; mobile gutter 16px |

### Reusable React components

Layout, Navigation, FormField, Status, Money, Chart and Dialog follow the SDD. Add small local primitives: Button, Card, EmptyState, ErrorPanel and LoadingSkeleton. CSS variables in base.css; layout.css for grid and breakpoints; components.css for variants. Use native controls and inline SVG with accessible labels; charts use SVG/CSS and accompanying values.

### Visual hierarchy and formatting

- One primary action per screen; secondary actions outlined; destructive actions text-labelled in confirmation dialogs. Avoid icon-only essential controls.
- Display INR with Indian grouping and up to two decimals, dates in Asia/Kolkata (IST), and month names in readable form. Show negative amounts with minus signs, never color alone.
- Use clear status words: Enquiry, Confirmed, In progress, Completed, Cancelled; payment badges: Unpaid, Partially paid, Fully paid; no agreed price = Not set.

## 03  Navigation & shared interactions

One authenticated application shell. Use a lightweight native hash router; route paths below are UI paths, not API endpoints. Refresh and browser back/forward should preserve valid routes.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|HaulBook                         Driver [v]  |   |HaulBook          [More] |
|---------------------------------------------|   |Page title               |
|Home        | Page title          [Action]   |   |[Primary action]         |
|Trips       | Breadcrumb / filter row        |   |[Filters]                |
|Price       |                                |   |Content card             |
|Customers   |  Content / cards / form        |   |Content card             |
|Payments    |                                |   |Content card             |
|Expenses    |                                |   |Content card             |
|My vehicle  |                                |   |-------------------------|
|Reports     |                                |   |Home Trips Dues More     |
|Sign out    |                                |   +-------------------------+
+---------------------------------------------+                              
```

| UI route (hash) | Destination / entry |
| --- | --- |
| #/login, #/register | Public login and registration |
| #/dashboard | Default authenticated home |
| #/trips, #/trips/new | Trip list and new enquiry |
| #/trips/:id, #/trips/:id/edit | Trip detail and allowed edits |
| #/pricing | Standalone calculator; trip detail also links to quote editor |
| #/customers, #/customers/:id | Customer list/detail; create/edit dialogs |
| #/payments | Current dues; recording via trip detail |
| #/expenses | Expense list; create/edit dialogs |
| #/vehicle, #/reports | Vehicle/pricing settings and monthly reports |

Mobile uses Home, Trips, Dues and More; More opens Price assistant, Customers, Expenses, My vehicle, Reports and Sign out. Avoid obscuring focused fields with sticky navigation. Tablet uses compact navigation and adaptive grids; no horizontal page overflow at 360px.

Auth guard checks GET /api/auth/me before rendering protected content; unknown routes show a safe Not found page with Home. Confirm discarding dirty forms before internal navigation; restore focus after dialogs. Filters reset page to 1, reflect selected values, and use explicit Apply/Reset on mobile. Back navigation should restore the previous filters where practical.

## 04  Account access & first-run setup

FR-001–002, FR-009, FR-022 | TC-001, TC-007. Public routes: login and register; first-run vehicle setup uses the same Vehicle screen (page 12).

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|HaulBook                                     |   |HaulBook                 |
|Your vehicle. Your business.                 |   |Sign in                  |
|                 Sign in                     |   |Email                    |
|                 Email [______________]      |   |[_______________________]|
|                 Password [___________]      |   |Password                 |
|                 [ Show password ]           |   |[_______________________]|
|                 [       Sign in       ]     |   |[Show password]          |
|                 New? Create account         |   |[      Sign in          ]|
+---------------------------------------------+   |Create account           |
                                                  +-------------------------+
```

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Create account                               |   |Create account           |
|Name [________________________]              |   |Name [________________]  |
|Email [_______________________]              |   |Email [_______________]  |
|Password [____________________]              |   |Password [____________]  |
|[Show password]                              |   |[Show password]          |
|[Create account]   [Back to sign in]         |   |[Create account]         |
+---------------------------------------------+   |Back to sign in          |
                                                  +-------------------------+
```

### Fields and actions

| Screen | Fields and behavior |
| --- | --- |
| Login | Email (required, email input); password (required, current-password autocomplete); Show/Hide password; Sign in; Create account link. |
| Register | Name 1–80 characters, email, password 12–128 characters (proposed SDD bounds); new-password autocomplete; show password; Create account; Back to sign in. |
| First run | After login, dashboard displays Set up your vehicle when GET /vehicle returns null. Primary CTA opens Vehicle; driver may dismiss and manually enter agreed trip prices. |
| Session | Sign out via POST /auth/logout; clear in-memory auth state on success. No persistent password or token storage in the browser. |

### Interaction and states

- Registration returns 201, then direct to login with a success message; no automatic sign-in. Login loads user and CSRF token; redirect to dashboard or valid requested protected route.
- Invalid credentials: generic “Email or password is incorrect.” Duplicate email: inline “An account already exists.” Rate limit: explain waiting before retry; no automated repeated submissions.
- Loading: disable only the submitting action, show “Signing in…” or “Creating account…”. On failure preserve email/name; never persist password. Session expiry redirects to sign-in and explains re-entry; do not send a mutation automatically after re-authentication.

API: POST /auth/register, POST /auth/login, GET /auth/me, POST /auth/logout (all under /api). Authentication, origin and CSRF handling follow SDD §10. Email is proposed, not yet user-validated; password reset is not in P0.

## 05  Dashboard

FR-020–021 | TC-007–008. The default home screen prioritizes today’s work and money owed, with accurate month-filtered totals.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Home / Business overview      [New trip +]   |   |Dashboard   [Dec 2026 v] |
|Month [December 2026 v]              IST     |   |[+ New trip]             |
|[Revenue 6,000] [Collections 4,500]          |   |[Revenue 6,000]          |
|[Expenses 1,200] [Operating surplus 4,800]   |   |[Collections 4,500]      |
|[Cash surplus 3,300] [Completed trips 3]     |   |[Expenses 1,200]         |
|[Current dues 1,500 - all dates] [View dues] |   |[Operating surplus 4,800]|
|---------------------------------------------|   |[Cash surplus 3,300]     |
|Quick actions: Quote | Payment | Expense     |   |[Completed trips 3]      |
|Upcoming confirmed trips      [All trips]    |   |[Dues 1,500 - all dates] |
|11:30 Mallampet > Kukatpally  INR 1,600      |   |[Quote] [Payment]        |
|Recent activity: Payment INR 1,000           |   |[Expense]                |
|[Set up vehicle] if profile missing          |   |Upcoming / Recent        |
+---------------------------------------------+   +-------------------------+
```

### Metric definitions and actions

| Area | Behavior |
| --- | --- |
| Month selector | Default current IST month; changing month refreshes monthly totals; current dues, upcoming trips and recent activity remain current, not month filtered. |
| Revenue / collections | Revenue = completed trips by completion date; collections = actual payments by receipt date, including advances. |
| Expenses / surpluses | Expenses by expense date; operating surplus = revenue minus expenses, not accounting profit; cash surplus = collections minus expenses. |
| Dues / upcoming | All-date completed-trip balances; upcoming confirmed trips sorted by scheduled time. Select a trip to open details. |
| Quick actions | New trip, Price assistant, Record payment (eligible trip selector), Add expense. Recent activity links to its source when available. |

GET /api/dashboard/summary?month=YYYY-MM. Re-fetch after successful writes; never calculate authoritative totals from a paginated list. On empty data show zero totals and “Create your first trip.” On fetch failure show Retry, not zeros masquerading as a successful response. P1 reminders appear only when enabled.

## 06  Trips — list & search

FR-006–007; optional FR-008 | TC-002, TC-009. Primary route: #/trips. Display a searchable operational register, not a financial ledger.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Trips                           [New trip +] |   |Trips          [+ New]   |
|[Search pickup/drop] [Status v] [Customer v] |   |[Search route] [Filters] |
|[From date] [To date] [Apply] [Reset]        |   |Confirmed | 16 Dec 11:30 |
|---------------------------------------------|   |Mallampet > Miyapur      |
|Route / Customer     Schedule    Status      |   |ABC Furniture            |
|Mallampet > Miyapur  16 Dec 11:30 Confirmed  |   |INR 1,600       [Open]   |
|ABC Furniture       Agreed INR 1,600 [Open]  |   |-------------------------|
|Kukatpally > Ameerpet 16 Dec 15:00 Enquiry   |   |Enquiry | 16 Dec 15:00   |
|Sri Traders         Agreed not set   [Open]  |   |Kukatpally > Ameerpet    |
|---------------------------------------------|   |Sri Traders              |
|Showing 1-20 of 42       [Prev] 1 2 [Next]   |   |Price not set   [Open]   |
+---------------------------------------------+   |[Prev] 1 [Next]          |
                                                  +-------------------------+
```

### Filters and presentation

| Control | Behavior |
| --- | --- |
| Search | Route area text, trimmed; submit/clear search. |
| Status | All, Enquiry, Confirmed, In progress, Completed, Cancelled. |
| Customer | Select from owner-scoped customers; show All customers option. |
| Scheduled date | Inclusive local calendar dates converted to SDD half-open interval [from,to) in IST; end date maps to next midnight. Reject reversed range. |
| Pagination | 20 records by default; server sort by scheduled date with ID tie-breaker. Preserve filter criteria when paging. |

### States and permissions

GET /api/trips with search, status, customerId, from, to, page and limit. Mobile rows become stacked cards with labelled status and agreed price; do not truncate route text beyond usability. Tap Open to view details. Empty account: “No trips yet” + New trip. Filter no-match: “No trips match these filters” + Reset. Retry failed queries. No bulk delete; eligible enquiry deletion is only in detail.

P1 Duplicate action belongs in Trip Details. A duplicate opens a new enquiry with a new schedule and no payments, quote snapshot or completion history.

## 07  Trip form — create & edit enquiry

FR-003–004, FR-011 | TC-002, TC-004. Keep the form divided into Customer, Journey, Schedule and Notes. Required fields are labelled; optional fields are explicitly identified.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|New trip / Edit enquiry            [Cancel]  |   |New trip         [Back]  |
|Customer [Choose customer v] [+ Add customer]|   |Customer [Choose v]      |
|Pickup area [________]  Drop area [________] |   |[+ Add customer]         |
|Address / map link (optional, each endpoint) |   |Pickup area [__________] |
|Schedule [Date] [Time] IST                   |   |Drop area [____________] |
|Load category [Furniture v]                  |   |[Address / map options]  |
|Goods description [________________________] |   |Date [____] Time [____]  |
|Loaded km [____] Additional km [____]        |   |Load category [Other v]  |
|Notes (optional) [_________________________] |   |Goods [________________] |
|[Save enquiry]         [Save and get quote]  |   |Loaded km [___________]  |
+---------------------------------------------+   |Additional km [_______]  |
                                                  |Notes [_______________]  |
                                                  |[Save enquiry]           |
                                                  |[Save and get quote]     |
                                                  +-------------------------+
```

| Field group | Rules / behavior |
| --- | --- |
| Customer | Required owner customer. Inline create dialog retains draft; after successful creation select returned customer. |
| Journey | Pickup/drop area required; optional address and HTTP(S) map link for each. No automatic routing, distance calculation or link fetching. |
| Schedule | Date and time required; explicit IST display; serialize with offset. Planned end optional P1 only and must be after start. |
| Load / distance | Category: furniture, retail, construction, household, other; goods text required. Loaded and additional km finite, 0–10,000 each. Additional includes empty return and approach travel. |
| Notes | Optional; bounded to server limits; no sensitive payment data. |

POST /api/trips creates enquiry. PATCH /api/trips/:id uses version for edit. Save and get quote first saves the enquiry, then opens pricing context; never show success until saved. Changing distances invalidates current snapshot; explain and offer recalculate. Nonterminal confirmed/active trips may edit notes only; terminal trips read-only. Stale version: preserve draft, reload current record and let driver reconcile. P1 overlap warning is advisory, not blocking.

## 08  Trip details — lifecycle & ledger

FR-005–007, FR-011, FR-014–017, FR-019 | TC-003–006. Detail is the operational hub; trip and payment status are separate.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Trip detail / TRP (synthetic)     [Edit]     |   |Trip details      [Back] |
|Mallampet > Kukatpally | ABC Furniture       |   |Confirmed                |
|[Confirmed]     [Partially paid]             |   |Partially paid           |
|16 Dec 11:30 IST | Furniture | 30 + 30 km    |   |Mallampet > Kukatpally   |
|Quoted 1,800 | Agreed 1,600 | Paid 1,000     |   |ABC Furniture | 11:30    |
|Remaining 600     [Record payment]           |   |Agreed INR 1,600         |
|---------------------------------------------|   |Paid INR 1,000           |
|Quote snapshot / cost breakdown [View]       |   |Remaining INR 600        |
|Payments: 1,000 UPI, 16 Dec                  |   |[Record payment]         |
|Expenses: Toll 100                [Add]      |   |Quote / payments         |
|Notes: Loading assistance                    |   |Expenses [Add expense]   |
|[Start trip]       Cancel disabled: payment  |   |Notes                    |
+---------------------------------------------+   |[Start trip]             |
                                                  |Cancel disabled: payment |
                                                  +-------------------------+
```

| Trip state | Available actions |
| --- | --- |
| Enquiry | Edit; calculate/save quote; confirm with positive agreed price; cancel; delete after explicit confirmation (no financial records). |
| Confirmed | Start trip; record advance; add expense; edit notes; cancel only if no payments. Agreed price and route locked. |
| In progress | Complete trip; record payment/expense; edit notes. No cancellation or backward transition. |
| Completed | Read-only trip fields; record remaining payment; add expense; view ledger. No delete. |
| Cancelled | Read-only trip; no payment or new linked expense; retain historical expenses. |

GET /api/trips/:id; PATCH /trips/:id/status with version, status and agreedPaise for confirmation; DELETE with If-Match quoted version only for an eligible enquiry. Confirmation dialog shows a positive agreed price input (INR) and optional quoted price for the enquiry, the saved break-even when available, and a below-cost warning; allows deliberate continuation. Record an actual quoted price via enquiry edit before confirmation (do not equate the suggested opening quote with a sent quote). If cancellation blocked by payment, state “Payments are recorded. Cancellation requires reconciliation, not supported in this version.” No refund simulation.

After any state change refetch detail, dashboard and affected lists. 409: show current server state, reload and let user decide; 404: return to trip list. Payment and expense actions use pages 10–11.

## 09  Price assistant — quotation & history

FR-009–013 | TC-004, TC-009. Standalone calculator plus enquiry-linked mode. The server is the source of all quotation results.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Price assistant          [Vehicle settings]  |   |Price assistant          |
|Loaded km [30]  Additional km [30]           |   |Loaded km [30]           |
|Estimated hours [3]  Extras INR [100]        |   |Additional km [30]       |
|Applied rates: 12 km/L, diesel INR 96/L      |   |Hours [3]                |
|Wear INR 3/km | Time INR 100/h               |   |Extras INR [100]         |
|Fixed 0 | Margin 20% | Buffer 10%            |   |[View applied rates]     |
|[Calculate quote]                            |   |[Calculate quote]        |
|---------------------------------------------|   |-------------------------|
|Fuel 480 | Wear 180 | Time 300 | Extra 100   |   |Break-even INR 1,060     |
|Break-even 1,060    Target 1,325             |   |Target INR 1,325         |
|Suggested opening INR 1,500                  |   |Opening INR 1,500        |
|[Save quote to enquiry]   [Manual price]     |   |[Save to enquiry]        |
+---------------------------------------------+   |[Manual price]           |
                                                  +-------------------------+
```

### Calculation and display

Distances 0–10,000 km each; duration 0–720 hours; extras INR 0–10 lakh. Extras include estimated toll, loading and other costs; do not add the same estimate twice. Display vehicle settings from server, not arbitrary defaults. Show total km and itemized costs. Formula and rounding follow SDD §7. Example reproduces SRS TC-004: INR 1,060 cost, INR 1,325 target, INR 1,500 opening. Explain “Estimate based on your settings, not a market rate.”

### Interaction rules

- POST /api/pricing/calculate returns current settingsVersion and breakdown, without writing. Changes to inputs make results stale and disable Save until recalculated.
- Linked enquiry uses its saved distances; PUT /api/trips/:id/quote sends version, settingsVersion and calculation inputs. Server recomputes and stores snapshot. On stale settings, calculate again and ask user to review. Standalone mode offers select/create enquiry before save; no standalone quote record.
- Missing settings: link to Vehicle or proceed to manual agreed price on enquiry. Manual price is positive on confirmation. Below-cost warning does not block. P1 history matches directional route/load category; label count <3 as small sample, no history as cost-only. P1 share opens reviewed quote in WhatsApp, never sends automatically.

## 10  Customers & collections

FR-003, FR-014–017 | TC-002, TC-005. Customer contact and current outstanding dues are related but distinct views.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Customers                      [+ Customer]  |   |Customers          [+]   |
|[Search name or phone]              [Find]   |   |[Search name/phone]      |
|ABC Furniture    [phone]                     |   |ABC Furniture            |
|[Call] [Details] [Edit]                      |   |Phone [masked sample]    |
|---------------------------------------------|   |[Call] [Details] [Edit]  |
|Customer details: ABC Furniture              |   |-------------------------|
|Phone [masked sample] | Notes | [Edit]       |   |Customer details         |
|Revenue 32,400 | Collections 28,200          |   |Revenue INR 32,400       |
|Completed-trip dues 4,200 | 18 trips         |   |Collections INR 28,200   |
|Trip history [View customer trips]           |   |Dues INR 4,200           |
|---------------------------------------------|   |[View trips]             |
|Dues: current all-date total [View balances] |   |[Open dues]              |
+---------------------------------------------+   +-------------------------+
```

### Customer screens

GET /api/customers search/page/limit; POST create, PATCH edit, GET /customers/:id for all-time metrics. Form: name (1–100 chars), required Indian mobile number (accept +91 or local format, normalize on server; 10 digits starting 6–9), notes optional (max 500). Duplicate 409: show existing customer search path rather than silently merging. No delete in P0. Call opens a tel: link; no call is placed automatically. Customer detail links to filtered Trips; no duplicated trip store.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Add / edit customer                          |   |Add / edit customer      |
|Name [ABC Furniture________________]         |   |Name [________________]  |
|Mobile [___________________________]         |   |Mobile [______________]  |
|Notes (optional) [_________________]         |   |Notes [_______________]  |
|[Cancel]                  [Save customer]    |   |[Save customer]          |
+---------------------------------------------+   +-------------------------+
```

### Payments / dues view

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Payments & dues (all dates) [Record payment] |   |Dues (all dates)         |
|Total outstanding INR 4,200                  |   |Total INR 4,200          |
|ABC Furniture       INR 4,200  [Expand]      |   |ABC Furniture INR 4,200  |
|  Trip A  INR 1,600   Paid 1,000    Due 600  |   |[Expand] Trip A due 600  |
|  Trip B  INR 3,600   Paid 0      Due 3,600  |   |[Record payment]         |
|  [Open trip] [Record payment]               |   |Trip B due 3,600 [Open]  |
+---------------------------------------------+   +-------------------------+
```

GET /api/dashboard/dues page/limit groups completed unpaid/partial trips; show overall total separately from page subtotals. Fully paid and cancelled excluded. Eligible-trip picker also supports advances on confirmed/active trips, which are not yet completed dues. Empty dues = “No outstanding completed-trip payments.”

## 11  Payment form & expense management

FR-014–019 | TC-005–006. Payments are append-only in P0; expenses can be edited or deleted. Use explicit monetary labels and server-confirmed balances.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Record payment / Trip A                      |   |Record payment           |
|Agreed INR 2,400 | Received INR 1,000        |   |Remaining INR 1,400      |
|Remaining INR 1,400                          |   |Amount INR [500.00]      |
|Amount INR [500.00]  Mode [UPI v]            |   |Mode [UPI v]             |
|Received [16 Dec 2026] [10:30] IST           |   |Date [16 Dec] [10:30]    |
|After payment (preview): INR 900 remaining   |   |Preview: INR 900 due     |
|[Cancel]                    [Record payment] |   |[Record payment]         |
+---------------------------------------------+   +-------------------------+
```

POST /api/trips/:id/payments; amount >0 and <= current balance; mode Cash/UPI/Bank; receipt date/time cannot be future. Convert decimal INR string exactly to integer paise; max two decimals. Preview is not authoritative. Generate UUID per intent, retain same key and normalized payload on ambiguous network retry; freeze submitted payload until reconciled; duplicate replay shows original receipt. On overpayment/409 reload current balance. On 201/200 clear form and refresh. No edit/delete/refund; fully paid disables new payment.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Expenses                         [+ Expense] |   |Expenses       [+ Add]   |
|[Date from/to] [Category v] [Trip v] [Apply] |   |[Filters]                |
|Fuel   General         16 Dec   INR 1,000    |   |Fuel | General | 16 Dec  |
|Toll   Trip A          16 Dec     INR 100    |   |INR 1,000 [Edit] [Delete]|
|[Edit] [Delete]                         [>]  |   |Toll | Trip A | 16 Dec   |
|---------------------------------------------|   |INR 100 [Edit] [Delete]  |
|Add expense: Category [Fuel v]               |   |-------------------------|
|Amount INR [____] Date/Time [____] IST       |   |Add expense: Category    |
|Link: [General / eligible trip v]            |   |Amount INR / Date / Time |
|Note (optional) [________] [Save expense]    |   |General or trip / Note   |
+---------------------------------------------+   |[Save expense]           |
                                                  +-------------------------+
```

GET/POST /api/expenses; PATCH/DELETE /expenses/:id. Categories fuel, toll, loading, parking, maintenance, insurance, other; positive amount; valid date/time; note optional. Link to confirmed/active/completed owner trip or General; existing cancelled-trip link may be retained on edit. Filter dates with IST boundaries. Confirm delete with amount/category; refetch list, details and reports. Do not count linked expense twice. Empty results and server errors have Reset/Retry.

## 12  My vehicle & price settings

FR-009, FR-022; optional FR-024 | TC-004, TC-007, TC-009. One vehicle profile per account. This is the settings screen, not a fleet management system.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|My vehicle / Pricing settings                |   |My vehicle               |
|Vehicle model [Bada Dost_______________]     |   |Model [Bada Dost]        |
|Registration (optional) [______________]     |   |Registration (optional)  |
|---------------------------------------------|   |Mileage km/L [12]        |
|Mileage km/L [12]  Diesel INR/L [96]         |   |Diesel INR/L [96]        |
|Wear INR/km [3]    Owner time INR/h [100]    |   |Wear INR/km [3]          |
|Fixed allocation INR/trip [0]                |   |Time INR/h [100]         |
|Profit margin % [20]  Bargain buffer % [10]  |   |Fixed INR/trip [0]       |
|[Explain cost assumptions]                   |   |Margin % [20]            |
|[Save settings]                              |   |Buffer % [10]            |
|P1 only: service / document due dates        |   |[Save settings]          |
+---------------------------------------------+   |P1 reminders (optional)  |
                                                  +-------------------------+
```

| Input | Validation and guidance |
| --- | --- |
| Model / registration | Model required; registration optional. Use only bounded text accepted by API. |
| Mileage | Greater than 0, up to 100 km/L; “How far does your vehicle travel on one litre?” |
| Diesel / wear / time / fixed | Non-negative INR, up to INR 10 lakh per field (SDD engineering cap); convert to paise. User chooses rates; no real-world default silently applied. |
| Margin / buffer | Margin 0–99.99%; buffer 0–100%; at most two decimal percentage places; convert to basis points. Margin is profit as share of selling price, not markup. |

GET /api/vehicle returns null for first run; PUT /api/vehicle sends complete pricing object and version when editing. On save success, show “Settings saved. Future quotations use these rates; saved quotes do not change.” On 409 preserve draft and reload for review. No requirement for live fuel price, GPS, odometer tracking or automatic maintenance estimates.

P1 reminder editor: service, insurance, fitness or pollution, date-only and optional note; PUT /api/vehicle/reminders with version. Label Overdue before today, Due soon within 30 days inclusive, Upcoming later. Display on dashboard only; no automatic notifications or compliance guarantee.

## 13  Reports & financial interpretation

FR-020–023 | TC-007. Reports explain the business, not merely present attractive charts. All data is provided by the selected-month reporting API.

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Reports                       [December v]   |   |Reports       [Dec 2026] |
|Revenue 6,000  Collections 4,500             |   |Revenue INR 6,000        |
|Expenses 1,200 Operating surplus 4,800       |   |Collections INR 4,500    |
|Cash surplus 3,300 | Completed trips 3       |   |Expenses INR 1,200       |
|---------------------------------------------|   |Operating surplus 4,800  |
|Daily revenue / collections / expenses       |   |Cash surplus INR 3,300   |
|  Revenue   |||||  |||  ||||||               |   |Daily trends [Chart]     |
|  Expenses  ||     |    ||                   |   |[View daily values]      |
|[View daily values]                          |   |Expense categories       |
|Expense categories: Fuel 1,000 | Toll 200    |   |Top customers            |
|Top customers: ABC Furniture 4,000           |   |Top routes               |
|Top routes: Mallampet > Miyapur 2,400        |   |[View dashboard]         |
+---------------------------------------------+   +-------------------------+
```

### Report sections

| Section | Behavior |
| --- | --- |
| Summary | Use same month and definitions as dashboard. Operating surplus is recorded revenue minus expenses, not audited accounting profit. |
| Daily trend | SVG/CSS chart with labelled axes, legend and distinct patterns or direct labels; zero-fill missing IST days. Accessible daily values table. |
| Expense categories | Amounts and percentages of total; zero total shows no-data message, not NaN. |
| Customer / route rankings | Completed-trip revenue, directional pickup → drop. Use server order and deterministic ties. State “Top customers/routes” and distinguish subset from total. |
| Current dues | Link to Payments. Do not blend all-date dues into selected-month revenue or collections. |

GET /api/reports/monthly?month=YYYY-MM and GET /dashboard/summary for summary metrics if needed. Month selection applies to both requests; prevent stale responses from replacing newer data. Partial fetch error: keep valid section marked current and show Retry for failed section. Empty month: show zero values and “No activity for this month.” No export in P0.

All charts use synthetic examples here. In production, labels and totals must reconcile to API results. Concurrent changes can cause temporary report differences; refresh reconciles per SDD §9.

## 14  Interaction states, accessibility & privacy

NFR-002–005, NFR-008 | TC-008. Shared behavior is part of every screen, not an optional cosmetic layer.

| State / error | UI response and recovery |
| --- | --- |
| Loading | Use skeleton or concise loading message with aria-busy. Disable duplicate submit; preserve navigation. |
| Empty | Distinguish first-use, zero financial data and filter no-match. Show relevant action, e.g. New trip or Reset filters. |
| 400 validation | Map error.fields to inputs; show summary and focus first invalid field; retain values. |
| 401 auth / expiry | Clear auth context, redirect to login; explain session expired. Do not replay unsaved writes automatically. |
| 403 CSRF / origin | Show “Session verification failed. Reload and try again.” Refresh session; do not bypass. |
| 404 missing / inaccessible | Generic “Record not found”; safe back link; no owner information leakage. |
| 409 conflict | Specific duplicate, stale version, invalid transition, payment limit or overpayment; reload server state and review. |
| 413 / 429 | Explain input too large / too many requests; shorten content or wait before retry. |
| 500 / 503 / network | Show plain-language failure, retry and preserve unsaved fields where possible. Financial submission uncertainty requires same intent retry, not a new payment. |
| Success | Announce saved/recorded only after server response; clear appropriate form, refetch affected data. No optimistic financial writes. |

```text
DESKTOP (schematic)                               MOBILE (schematic)
+---------------------------------------------+   +-------------------------+
|Record payment - cannot save                 |   |Record payment           |
|Amount INR [1,600.00]                        |   |Amount [1,600.00]        |
|Error: only INR 1,400 remains.               |   |Only INR 1,400 remains.  |
|[Reload balance]              [Cancel]       |   |[Reload balance]         |
+---------------------------------------------+   |[Cancel]                 |
                                                  +-------------------------+
```

### Accessibility and form conventions

- Target 4.5:1 normal-text contrast, 44px controls, visible focus, semantic headings, label every input, link field errors with aria-describedby and aria-invalid; use aria-live for status messages.
- Dialog: focus first safe action, trap focus, Escape cancels when safe, restore initiating control; use confirmation for delete and cancellation. Keyboard test all flows; at 360px no horizontal page scroll. Respect reduced motion; avoid hover-only interactions.
- Use inputMode decimal for money, numeric/tel for phone, email autocomplete and appropriate password autocomplete. Keep labels visible, do not rely on placeholder text. Use local draft state, never persist credentials or sensitive business records in localStorage.
- Use synthetic names, contacts, vehicle registration and amounts in screenshots/demo. No private driver data in Git, no live GPS, no payment credentials. Use the centralized Fetch wrapper, in-memory CSRF, same-origin session cookies and text escaping.

## 15  Conditional features, traceability & sign-off

P1 must not delay a stable P0. Render optional controls only after implementation and testing; do not show dead buttons in the submitted application.

| P1 screen / action | Interface contract |
| --- | --- |
| Duplicate trip (FR-008) | Trip detail → Duplicate → choose schedule → new enquiry; exclude payment/history/snapshot. Overlap warning only when both interval ends available. |
| Route history (FR-012) | Pricing → comparable route/load statistics count/min/median/max/last. Fewer than 3 labelled small sample; no guaranteed market price. |
| WhatsApp (FR-013) | Trip form paste dialog returns candidate phone/map links; user confirms manual placement. Quote share preview with reviewed text opens WhatsApp; no automatic send or link fetch. |
| Reminders (FR-024) | Vehicle editor → date-only reminders → dashboard due soon/overdue; no external alerts. |

### Screen-to-requirement traceability

| Screen(s) | Requirements / test IDs |
| --- | --- |
| Account and shell | FR-001–002; TC-001, TC-008 |
| Trips list/form/detail | FR-004–007; TC-002–003 |
| Pricing / vehicle | FR-009–011, FR-022; TC-004, TC-007 |
| Customers | FR-003, FR-007; TC-002 |
| Payments / dues | FR-014–017; TC-005 |
| Expenses | FR-018–019; TC-006 |
| Dashboard / reports | FR-020–023; TC-007 |
| Shared states / P1 | NFR-001–008; TC-008; FR-008, 012–013, 024; TC-009 |

### Acceptance walkthrough and review

At 360px and desktop, register → login → vehicle → customer → enquiry → calculate/save quote → confirm → start → complete → record partial payment → expense → inspect dashboard/dues/reports. Verify keyboard, empty/loading/error and conflict states; compare totals with seeded records. Independently verify quotation and payment values. Record actual pass/fail in TEST-PLAN.md and genuine Code0 activities in CODE0-LOG.md.

Open decisions: validate driver language, email login, input caps and cancellation needs; confirm visual preferences. P2 excluded: multiple vehicles, marketplace, GPS/maps APIs, payment processing, offline/PWA, multilingual UI and exports. This is a planned UI specification; no driver usability study, implementation or test result is claimed.
