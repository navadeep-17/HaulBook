# HaulBook

HaulBook is a mobile-first business management dashboard for independent goods-vehicle owner-drivers. It keeps direct customer bookings, quotations, trip progress, expenses, collections and outstanding dues in one owner-scoped workspace.

## The problem

Owner-drivers often receive bookings through phone calls and messaging apps while keeping prices, trip notes, expenses and payment records in separate places. HaulBook provides one consistent record from enquiry through collection. It uses the driver's own vehicle-cost assumptions for quotations and keeps actual receipts and expenses separate from estimates.

## Current capabilities

- Public product landing page with authentic desktop/mobile previews and direct dashboard access for signed-in owners.
- Email registration, secure sessions, logout and owner isolation.
- Saved quotation/agreed-fare previews, copy fallback and explicitly opened WhatsApp links; sending remains manual.
- Customer directory with normalized Indian mobile numbers, search, pagination and history.
- Vehicle settings and deterministic cost-based quotation assistant.
- Customer counteroffer evaluation, travel scenario comparison and directional route/load history from completed trips.
- Completed-trip performance showing collections, recorded expenses, surplus and revenue per planned kilometre, with estimates clearly distinguished.
- Trip enquiries, quotation snapshots, confirmation, start, completion and cancellation safeguards.
- Atomic embedded payments with idempotent retries, advances, partial payments and dues grouped by customer.
- General and trip-linked expense records with editing, deletion and filters.
- Dashboard summaries and monthly reports with IST date boundaries, daily values, categories, customers and directional routes.
- Responsive mobile and desktop layouts using plain CSS.

Business records shown by the application come from MongoDB. The project does not use simulated financial records.

## Demonstration

Use the [two-minute demonstration guide](docs/DEMO.md) with synthetic data. The recommended scenario confirms a ₹2,400 trip, records a ₹500 advance, adds ₹850 of expenses, collects ₹1,000, completes the trip, then collects the final ₹900.

Screenshots are kept in the [screenshot gallery](docs/screenshots/README.md). The latest [before-and-after comparison](docs/screenshots/batch-8/README.md) uses the same synthetic browser workflow to show the driver-focused UI refinement.

![Refined dashboard](docs/screenshots/batch-8/after/dashboard-1280.png)

![Refined price assistant](docs/screenshots/batch-8/after/quote-1280.png)

Additional current captures cover [trips](docs/screenshots/batch-8/after/trips-1280.png), [trip details](docs/screenshots/batch-8/after/completed-trip-1280.png), [customers](docs/screenshots/batch-8/after/customers-1280.png), [expenses](docs/screenshots/batch-8/after/expenses-1280.png), [payments on mobile](docs/screenshots/batch-8/after/payments-390.png) and the [mobile dashboard](docs/screenshots/batch-8/after/dashboard-390.png).

## Technology stack

- MongoDB and the official MongoDB Node.js driver
- Express.js and Node.js
- React.js with Hooks and Context
- JavaScript, native Fetch and plain CSS
- Vite for frontend development and builds
- Node.js built-in test runner

No Mongoose, Axios, Redux, React Router, Tailwind CSS, TypeScript, chart library or external API is used.

## Architecture

```mermaid
flowchart LR
  Browser[React browser UI] -->|Native Fetch and same-origin cookie| API[Express application]
  API --> Auth[Auth, Origin, CSRF and validation middleware]
  API --> Routes[Routes and controllers]
  Routes --> Services[Domain services]
  Services --> Repositories[Owner-scoped repositories]
  Repositories --> Mongo[(MongoDB)]
```

The backend is a modular monolith. Routes map HTTP requests, controllers map responses, services contain business rules and repositories contain MongoDB access. Payment entries are embedded in trip documents so the balance predicate and receipt append can be one atomic update.

```mermaid
erDiagram
  USERS ||--o{ SESSIONS : owns
  USERS ||--|| VEHICLES : configures
  USERS ||--o{ CUSTOMERS : records
  USERS ||--o{ TRIPS : owns
  CUSTOMERS ||--o{ TRIPS : books
  TRIPS ||--o{ PAYMENTS : embeds
  USERS ||--o{ EXPENSES : records
  TRIPS o|--o{ EXPENSES : links
```

```mermaid
stateDiagram-v2
  [*] --> Enquiry
  Enquiry --> Confirmed
  Enquiry --> Cancelled
  Confirmed --> InProgress
  Confirmed --> Cancelled
  InProgress --> Completed
  Completed --> [*]
  Cancelled --> [*]
```

```mermaid
flowchart TD
  Inputs[Distance, hours and extras] --> Calculate[Server pricing service]
  Settings[Vehicle settings version] --> Calculate
  Calculate --> Breakdown[Cost, target and opening quote]
  Breakdown --> Snapshot[Enquiry quote snapshot]
  Snapshot --> Confirm[Agreed price confirmation]
```

```mermaid
sequenceDiagram
  participant UI as Browser
  participant API as Express
  participant DB as MongoDB
  UI->>API: POST payment with Idempotency-Key
  API->>DB: findOneAndUpdate owner, state, key, balance and entry-cap predicates
  alt predicate succeeds
    DB-->>API: updated trip with embedded receipt
    API-->>UI: receipt and current balance
  else predicate fails
    API->>DB: read authorized trip
    DB-->>API: existing key or current state
    API-->>UI: replay, conflict or overpayment response
  end
```

The source specifications are [SRS](docs/SRS.md), [SDD](docs/SDD.md), [UI/UX](docs/UI-UX.md), [approved decisions](docs/DECISIONS.md), [API reference](docs/API.md) and [requirements traceability](docs/REQUIREMENTS-TRACEABILITY.md).

## Main workflows

1. Register and sign in.
2. Configure one vehicle and its operating assumptions.
3. Create or select a customer.
4. Create an enquiry with route, schedule, goods and distance.
5. Calculate and save a quotation snapshot; preview and copy the customer-facing message.
6. Confirm an agreed price, then start and complete the trip.
7. Record advances, expenses and later collections.
8. Review all-date dues, monthly dashboard metrics and reports.

## Repository structure

```text
client/src/pages       React screens
client/src/components  Shared layout, forms, states and charts
client/src/services    Native Fetch API client
server/src/routes      HTTP routes
server/src/controllers HTTP response mapping
server/src/services    Authentication, pricing, trips and finance rules
server/src/repositories MongoDB access and atomic updates
server/tests            Unit and isolated MongoDB integration tests
docs                    Specifications, QA evidence and demonstration material
```

## Prerequisites

The verified local environment uses Node.js 26.15.0, npm 11.21.3 and MongoDB 8.0.40. A supported Node.js LTS release meeting the package engine requirements is suitable. MongoDB must listen on `127.0.0.1:27017` for the default local commands.

## Installation and development

From the repository root:

```sh
npm --prefix server ci
npm --prefix client ci
cp server/.env.example server/.env
npm --prefix server run dev
```

In another terminal:

```sh
npm --prefix client run dev
```

Open [http://localhost:5173](http://localhost:5173). The browser Origin must match `APP_ORIGIN`. The Vite development server proxies `/api` to `127.0.0.1:4000`.

## Environment

`server/.env.example` contains the local development variables. Production requires an HTTPS `APP_ORIGIN` and injected database values. Never commit `.env` files.

## Production build and startup

```sh
npm --prefix server ci
npm --prefix client ci --include=dev
npm --prefix client run build
# Inject production secrets and configuration as described in DEPLOYMENT.md.
npm --prefix server start
```

Express serves `client/dist` and `/api` from one origin in production. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Testing

```sh
npm --prefix server test
npm --prefix client run build
git diff --check
```

The server suite uses isolated databases named `haulbook_<random>_test` and refuses unsafe cleanup targets. Additional evidence commands are documented in [docs/TEST-PLAN.md](docs/TEST-PLAN.md) and [docs/QA-REPORT.md](docs/QA-REPORT.md).

## Verified performance

On the verified local environment, 100 customers, 1,000 trips, 1,336 embedded receipts and 334 expenses produced these warm loopback measurements with three warmups and 20 measured requests:

| Endpoint | Median | p95 |
|---|---:|---:|
| Dashboard summary | 7.02 ms | 9.20 ms |
| Monthly report | 6.86 ms | 7.79 ms |
| Trip listing | 4.12 ms | 4.73 ms |
| Customer search | 1.79 ms | 2.32 ms |
| Outstanding dues | 4.22 ms | 4.92 ms |
| Expense listing | 1.56 ms | 1.86 ms |

This is a local synthetic workload measurement, not a hosted capacity guarantee.

## Security and data integrity

- Passwords use Node.js scrypt with per-user salts.
- Sessions are opaque, hashed in MongoDB, HTTP-only and expiring.
- Mutations require exact Origin and a session-bound CSRF token.
- Business records are scoped to the authenticated owner.
- Inputs use explicit field allowlists, bounds and escaped searches.
- Money is stored in integer paise.
- Payment appends use atomic MongoDB balance and idempotency predicates.
- Reports use independent revenue, receipt and expense reads.
- Production responses include CSP and HSTS headers.
- Logs contain request metadata and sanitized error codes, without request bodies or credentials.

## AI-assisted development experience

Four genuine Code0 VS Code extension activities reviewed pricing, payment consistency, route history and accessibility. Accepted changes add rounding and tied-history regressions, improve payment recovery and name the receipt fieldset. Codex independently reviewed and verified the changes. The [detailed activity log](docs/AI-DEVELOPMENT-LOG.md) separates Code0-reported results from independent checks and identifies unavailable prompt transcripts/session dates.

## Known limitations and future improvements

Route history is implemented as an approved [Batch 7 extension](docs/SMART-TRIP-ASSISTANT.md), limited to the latest 100 matching completed trips; it does not predict future prices. Trip duplication, reminders and WhatsApp booking-text parsing remain deferred; manual quotation sharing is implemented. P2 maps, live GPS, payment processing, offline synchronization, multilingual UI and exports are excluded. Expense writes do not have durable idempotency keys. Reports use separate reads and may briefly reflect concurrent changes until refreshed. Recorded-expense surplus is not comprehensive net profit. Physical-device accessibility review, deployment-specific TLS verification, registry advisory review and genuine Code0 records remain open.

Batch 7 verification and changed files are recorded in [the implementation report](docs/BATCH-7-REPORT.md). The assistant screenshot gallery includes authentic desktop and mobile captures of offers, scenarios, route history and performance.

Batch 8 adds a teal/slate design system, clearer dashboard priorities, today's trips, prominent quote results, expandable secondary details, responsive trip tables/cards and field-level feedback. Financial calculations and API contracts are unchanged. See the [UI extension](docs/UI-REFINEMENT.md) and [verification report](docs/BATCH-8-REPORT.md) for the 50-test result, eight-width browser coverage, zoom/accessibility checks and remaining limitations.

## Author

Thota Navadeep

## Submission material

- [Demonstration guide](docs/DEMO.md)
- [API reference](docs/API.md)
- [QA report](docs/QA-REPORT.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Submission checklist](docs/SUBMISSION-CHECKLIST.md)
- [Frigga Cloud email draft](docs/SUBMISSION-EMAIL.md)

## Batch 9 release preparation

The public landing page, saved quotation sharing, isolated GitHub CI workflow and hosted-runtime configuration are implemented. Batch 9 passed 58 tests and local production smoke; final Code0 review passes 60 server tests, the build and the browser workflow at eight widths. [Hosted CI run 50291322347](https://github.com/navadeep-17/HaulBook/actions/runs/50291322347) succeeded on commit 128e071. Live TLS/deployment remains unverified. See the [release report](docs/BATCH-9-REPORT.md), [deployment instructions](docs/DEPLOYMENT.md) and [new screenshot gallery](docs/screenshots/batch-9/README.md).

![Public landing page](docs/screenshots/batch-9/landing-1280.png)
