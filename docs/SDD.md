# HaulBook — Software Design Document (SDD v1.0)

Independent goods-vehicle driver business management dashboard

| Document control | Details |
| --- | --- |
| Version | 1.0 — proposed design baseline |
| Date | 16 December 2026 |
| Prepared for | Frigga Cloud Labs — Software Developer Intern assessment |
| Prepared by | Thota Navadeep |
| Status | Draft for implementation; not a completed implementation report |
| Requirements baseline | [SRS v1.0](SRS.md), 16 December 2026 |
| Stack | MongoDB, Express.js, React.js, Node.js; JavaScript |

## Purpose

Translate the SRS into an implementable, testable design for a single owner-driver and one vehicle per account. Define component boundaries, persistence, REST contracts, algorithms, security and verification. The SRS controls product scope; the forthcoming UI/UX specification will control screen layouts.

## Document map

| Section | Coverage |
| --- | --- |
| 1 | Architecture and technical decisions |
| 2–4 | MongoDB schemas, invariants and indexes |
| 5–6 | REST API contracts and request/response examples |
| 7 | Pricing and route analysis |
| 8 | Trip and payment consistency |
| 9 | Dashboard, reporting and optional features |
| 10 | Security and error handling |
| 11 | Repository structure and configuration |
| 12 | Verification, implementation order and release gates |

**Design status:** all schemas, contracts, indexes, tests and Code0 activities below are planned, not evidence of implementation. Driver requirements remain subject to stakeholder validation. Examples are synthetic and use integer paise unless explicitly stated otherwise.

# 1. Architecture and technical decisions

## 1.1 System architecture

```text
Mobile / desktop browser
        | React components, hooks, plain CSS
        | Native Fetch / JSON / same-origin cookie
        v
Express routes -> auth / CSRF / validation middleware
        | controllers (HTTP mapping)
        v
Services (pricing, lifecycle, payments, reporting)
        | repositories (owner-scoped queries)
        v
Official MongoDB Node.js driver -> MongoDB
```

Use a modular monolith, with a single Express application and one MongoDB database. Production serves the built React app and API from one origin; Vite proxies `/api` during development. This avoids a separate CORS deployment problem. React state is view state, never the source of truth for financial records.

| Component | Responsibility |
| --- | --- |
| React | Forms, responsive navigation, list filters, loading/error/empty states, charts using SVG/CSS. |
| Express | Routing, JSON parsing, session/CSRF checks, request validation, error mapping. |
| Service layer | Quote calculations, transitions, money invariants, date windows and reports. |
| Repository layer | Collection access, ownership filters, projections, atomic updates, index setup. |
| MongoDB | Persistent accounts, sessions, vehicles, customers, trips and expenses. |

## 1.2 Decisions and trade-offs

- Use only MERN runtime dependencies: React/React DOM, Express and the official `mongodb` driver. Vite is build tooling; Node built-ins provide crypto, environment loading and tests. No Mongoose, JWT library, CSS framework, chart library or external API.
- Embed bounded payment entries inside each trip rather than a separate payments collection. This refines the earlier conceptual seven-collection model: payment amount, status and idempotency can be protected by a single-document atomic update without replica-set transactions. Payment history remains individually addressable.
- Use server-side opaque sessions, same-origin cookies and CSRF tokens instead of JWT. Use manual distances and manually entered vehicle costs, not market-rate or map services.
- P0 is the submission gate; P1 is optional and P2 is excluded per SRS §1.3. Do not add untested optional features.

# 2. Data design: identities and settings

## 2.1 Common conventions

All document `_id` and reference fields are BSON ObjectIds; serialize them as strings in JSON. `createdAt`, `updatedAt`, `scheduledAt`, `completedAt`, `paidAt` and `expenseAt` are BSON Dates in UTC. Convert Asia/Kolkata local input into UTC; display IST. Date-only reminders use validated `YYYY-MM-DD` strings. Monetary values use non-negative safe integer paise (BSON numeric type, validated before writes). `userId` is server-derived, never trusted from request payload. Explicit field allowlists reject unknown properties; `version` is an integer optimistic-concurrency token where specified.

## 2.2 Collection: users

| Field | Type / constraint |
| --- | --- |
| `_id`, `createdAt`, `updatedAt` | ObjectId; Date; Date |
| `name` | String, trimmed, 1–80 characters |
| `email` | String, normalized lowercase, valid format, unique |
| `passwordHash`, `passwordSalt` | Hex strings from Node crypto scrypt; never returned to client |

Email is the approved registration identifier; customer phone is separate. Do not store plaintext passwords. Account role is implicit: owner-driver only.

## 2.3 Collection: sessions

| Field | Type / constraint |
| --- | --- |
| `_id`, `userId` | ObjectId; owner reference |
| `tokenHash` | SHA-256 hex of random session token; unique |
| `csrfToken` | Random opaque string, returned only to authenticated client |
| `createdAt`, `expiresAt` | Date; absolute expiry (7 days proposed) |

Cookie holds raw session token; database stores its hash. TTL index cleans expired sessions; middleware independently checks expiry on every request.

## 2.4 Collection: vehicles

| Field | Type / constraint |
| --- | --- |
| `_id`, `userId` | ObjectId; unique owner reference (one vehicle/account) |
| `model`, `registration` | Model required; registration optional string |
| `pricing` | Object: `mileageKmpl` > 0; `dieselPaisePerL`, `wearPaisePerKm`, `timePaisePerHour`, `fixedPaise` >= 0; `marginBps` 0–9999; `bufferBps` >= 0 (bounded to 10000 for P0) |
| `reminders` (P1) | Array of `{id, type, dueDate, note}`; service/insurance/fitness/pollution, date-only |
| `createdAt`, `updatedAt`, `version` | Date; Date; integer |

A vehicle can be created after registration; manual quote negotiation remains possible before setup. No assumed real-world mileage or diesel cost is silently applied. The user explicitly sets rates. Rates in paise and basis points (1% = 100 bps) are converted to driver-friendly INR and percent in React.

# 3. Data design: customers and trips

## 3.1 Collection: customers

| Field | Type / constraint |
| --- | --- |
| `_id`, `userId` | ObjectId; owner reference |
| `name`, `phone`, `phoneNormalized` | Name 1–100 chars; raw display phone; normalized Indian mobile (+91 followed by 10 digits, starting 6–9) |
| `notes` | String, optional, max 500 chars |
| `createdAt`, `updatedAt` | Date; Date |

Unique `(userId, phoneNormalized)` prevents duplicate contacts. P0 supports create/edit/list/view, not hard deletion (FR-007 safeguard). Search name and phone using bounded, escaped text, with paging. Customer historical metrics are computed, not stored.

## 3.2 Collection: trips

| Field | Type / constraint |
| --- | --- |
| `_id`, `userId`, `customerId` | ObjectId; customer must belong to same owner |
| `pickup`, `drop` | Objects `{area, address?, mapLink?}`; area required, optional link is HTTP(S) text only, never fetched by server |
| `routeKey`, `loadCategory`, `goods`, `notes` | Derived directional area key; category (furniture, retail, construction, household, other); goods text required; optional notes |
| `scheduledAt`, `plannedEndAt?` | Date; optional end > start (P1 overlap warning) |
| `loadedKm`, `additionalKm` | Finite non-negative number; extra travel includes empty return |
| `status` | `enquiry`, `confirmed`, `in_progress`, `completed`, `cancelled` |
| `quotedPaise`, `agreedPaise` | Optional positive integers until confirmation; agreed price locked thereafter |
| `quoteSnapshot` | Optional immutable pricing input/settings/results object (see §7); replaceable only in enquiry |
| `completedAt`, `cancelledAt` | Date or absent until transition |
| `payments`, `paidPaise` | Array of payment subdocuments; derived running sum maintained atomically; initial [] and 0 |
| `version`, `createdAt`, `updatedAt` | Integer starting 0; Date; Date |

Payment entry shape: `{id, requestKey, amountPaise, mode, paidAt, createdAt}`. `id` is an ObjectId; `requestKey` is a client-generated UUID; mode is `cash`, `upi` or `bank`. Entries are append-only. `paidPaise` must equal the sum of entries; it is an internal consistency counter, not independently editable. Keep a maximum of 1,000 entries per trip to bound document size; reject additional payments with a clear limitation. Normal driver trips are expected to need far fewer.

## 3.3 Integrity constraints

- Enquiry alone permits changing customer, route, schedule, distance, quotation and agreed price. Confirmed and later trips lock financial and route fields; transitions update only lifecycle fields. Notes can be amended only on nonterminal trips.
- No hard deletion except an enquiry without payments. Linked expenses are permitted only for confirmed, in-progress or completed trips, so an enquiry cannot acquire linked expenses. Terminal trips remain available for history.
- Payment status is calculated at read time: null if no agreed price; unpaid if total is zero; fully paid if equal to agreed amount; otherwise partially paid. Current dues include completed trips only.

# 4. Data design: expenses, relationships and indexes

## 4.1 Collection: expenses

| Field | Type / constraint |
| --- | --- |
| `_id`, `userId` | ObjectId; owner reference |
| `tripId` | Nullable ObjectId; same owner, confirmed/active/completed trip when newly linked |
| `category` | `fuel`, `toll`, `loading`, `parking`, `maintenance`, `insurance`, `other` |
| `amountPaise`, `expenseAt` | Positive safe integer; Date (user-entered business date/time) |
| `note`, `createdAt`, `updatedAt` | Optional string; Date; Date |

An expense represents one recorded cash outflow. It belongs to one trip or no trip. Cancellation does not erase previously incurred expenses; existing cancelled-trip links may be retained when editing the expense. Editing/deleting expenses is permitted, unlike payment entries.

## 4.2 Relationships

```text
users 1 --- N sessions
users 1 --- 1 vehicles
users 1 --- N customers 1 --- N trips
users 1 --- N trips     1 --- N embedded payment entries
users 1 --- N expenses  N --- 0..1 trips
```

Every query includes the authenticated owner. MongoDB does not enforce foreign keys: services validate references on creation/update. Customers are not deleted in P0; trips eligible for deletion cannot be linked to financial data. An expense/cancellation race may leave a real incurred expense on a cancelled trip, which is allowed; the expense remains in business totals.

## 4.3 Index plan

| Collection | Index keys / options |
| --- | --- |
| users | `{email:1}` unique |
| sessions | `{tokenHash:1}` unique; `{expiresAt:1}` TTL expireAfterSeconds:0 |
| vehicles | `{userId:1}` unique |
| customers | `{userId:1, phoneNormalized:1}` unique; `{userId:1, name:1}` |
| trips | `{userId:1, scheduledAt:-1}`; `{userId:1, status:1, scheduledAt:1}`; `{userId:1, customerId:1, scheduledAt:-1}` |
| trips (reporting) | `{userId:1, status:1, completedAt:1}`; `{userId:1, "payments.paidAt":1}`; P1 `{userId:1, routeKey:1, loadCategory:1, status:1, completedAt:-1}` |
| expenses | `{userId:1, expenseAt:1}`; `{userId:1, tripId:1}` |

Initialize indexes on startup before accepting writes. Duplicate key errors become 409. Start with these query-driven indexes; use explain and timings before adding more. Regex substring search is bounded but not guaranteed to use an index efficiently.

## 4.4 Validation boundary

Server validation is mandatory: field types, enums, lengths, finite values, safe arithmetic, ownership and allowed states. Optional MongoDB collection validators can reinforce structure, but must not replace cross-field service checks. Use a synthetic seed script, separate development/test database names and no real contact data in Git.

# 5. REST API contracts: account and operations

## 5.1 Conventions

Base path `/api`. JSON requests and responses. Success envelope `{data: ...}`; paginated lists add `{page, limit, total}` under `meta`. Error envelope is defined in §10. `201` for creation, `200` for read/update/action, `204` for deletion/logout; `204` has no body. All routes except register/login and health require a valid session; all authenticated mutations require the CSRF header. Never accept client-supplied `userId` or calculated totals.

List filters: `page` default 1, `limit` default 20, maximum 100. Sort by documented field with `_id` tie-breaker. Invalid filters return 400; empty result returns 200 and an empty array. The API uses ISO timestamps with explicit offset; report months use `YYYY-MM`.

## 5.2 Auth and vehicle

| Method / route | Input → output / rules |
| --- | --- |
| POST `/auth/register` | name, email, password → 201 public user; no automatic login |
| POST `/auth/login` | email, password → 200 user + csrfToken; sets session cookie |
| GET `/auth/me` | → user + csrfToken; no secrets |
| POST `/auth/logout` | → 204; remove session and clear cookie |
| GET `/vehicle` | → profile or null if not set up |
| PUT `/vehicle` | model, registration, complete pricing object, version for existing profile → saved profile (200/201) |
| GET `/health` | → 200 ready or 503 unavailable; no environment details |

## 5.3 Customers and trips

| Method / route | Input → output / rules |
| --- | --- |
| GET `/customers` | search, page, limit → paged list |
| POST `/customers` | name, phone, notes → 201 customer |
| GET `/customers/:id` | → customer + computed revenue, collections, completed dues and trip count |
| PATCH `/customers/:id` | name/phone/notes allowlist → updated customer |
| GET `/trips` | status, customerId, from, to, search, page, limit → paged trips |
| POST `/trips` | customerId, pickup/drop, schedule, load, goods, distances, notes → 201 enquiry; calculate/save quote separately |
| GET `/trips/:id` | → trip detail, quote, payments, balance, linked expense summary |
| PATCH `/trips/:id` | version and allowed enquiry fields including `quotedPaise` (or permitted notes) → updated trip |
| PATCH `/trips/:id/status` | version, status, agreedPaise on confirmation → updated trip; invalid transition 409 |
| DELETE `/trips/:id` | `If-Match` version as quoted integer → 204 only for unfinanced enquiry |

The date range for trip listing is `[from,to)` on scheduledAt. List projections omit full payment arrays and quote breakdowns; retrieve them via trip detail. No customer DELETE endpoint in P0. Display status labels in the UI; keep API enum values stable.

# 6. REST API contracts: pricing and finance

| Method / route | Input → output / rules |
| --- | --- |
| POST `/pricing/calculate` | loadedKm, additionalKm, hours, extraPaise → current settings + breakdown and quote; no write |
| PUT `/trips/:id/quote` | version + calculation inputs + settingsVersion → recomputed snapshot saved to enquiry; stale settings 409 |
| GET `/trips/:id/payments` | → entries, agreedPaise, paidPaise, balancePaise, paymentStatus |
| POST `/trips/:id/payments` | amountPaise, mode, paidAt; `Idempotency-Key` UUID header → payment and current balance; 201 or 200 replay |
| GET `/expenses` | from, to, category, tripId, page, limit → paged expenses |
| POST `/expenses` | amountPaise, category, expenseAt, optional tripId/note → 201 expense |
| PATCH `/expenses/:id` | allowed fields → updated expense |
| DELETE `/expenses/:id` | → 204 |
| GET `/dashboard/summary` | month → metrics, current dues, upcoming trips, recent activity |
| GET `/dashboard/dues` | page, limit → completed-trip balances and customer subtotals for listed groups |
| GET `/reports/monthly` | month → daily series, category totals, customer/route rankings |
| GET `/pricing/history` (P1) | pickupArea, dropArea, loadCategory → count/min/median/max/last |
| POST `/trips/:id/duplicate` (P1) | new scheduledAt → 201 new enquiry |
| POST `/trips/parse-message` (P1) | text → phone/map link candidates, no automatic save |
| PUT `/vehicle/reminders` (P1) | version, reminders → updated vehicle |

## 6.1 Contract example: calculate quote

```json
{
  "loadedKm": 30, "additionalKm": 30,
  "hours": 3, "extraPaise": 10000
}
```

```json
{"data":{"settingsVersion":1,"totalKm":60,"fuelPaise":48000,
  "wearPaise":18000,"timePaise":30000,"fixedPaise":0,
  "extraPaise":10000,"costPaise":106000,"targetPaise":132500,
  "openingPaise":150000}}
```

Illustrative vehicle settings: mileage 12, diesel 9600 paise/L, wear 300 paise/km, time 10000 paise/hour, fixed 0, margin 2000 bps, buffer 1000 bps. Actual API also returns the applied settings for review.

## 6.2 Contract example: partial payment

`POST /api/trips/:id/payments` with `Idempotency-Key: <UUID>` and `X-CSRF-Token: <token>`.

```json
{"amountPaise":50000,"mode":"upi","paidAt":"2026-12-16T10:30:00+05:30"}
```

For an agreed price of 240000 paise and previous payments of 100000, response returns the new payment entry, `paidPaise:150000`, `balancePaise:90000`, `paymentStatus:"partially_paid"`. Replay with identical payload returns the original entry plus current totals; reuse of the key with different payload returns 409.

# 7. Pricing engine and quote snapshots

## 7.1 Pure calculation service (FR-009–011)

`calculateQuote(settings, input)` is deterministic and has no database or HTTP dependencies. Validate all numeric inputs before calculation. Input caps for the initial product: each distance <= 10,000 km, duration <= 720 hours, mileage > 0 and <= 100 km/L; individual user-entered money fields <= 100,000,000 paise (INR 10 lakh). Reject unsafe intermediate or output values; never persist NaN or Infinity. These are engineering limits, not vehicle specifications.

```text
D = loadedKm + additionalKm
fuel = round(D / mileageKmpl * dieselPaisePerL)
wear = round(D * wearPaisePerKm)
time = round(hours * timePaisePerHour)
cost = fuel + wear + time + fixedPaise + extraPaise
target = ceil(cost * 10000 / (10000 - marginBps))
opening = ceil(target * (10000 + bufferBps) / 50000000) * 5000
```

Use nearest paise for individual costs, then ceil target to a paise and opening to INR 50 (5,000 paise). Exact multiples remain unchanged. Guard arithmetic with safe-integer checks (or use BigInt for the integer target and opening ratios, converting only verified outputs to safe Number). Margin is profit divided by selling price, not markup on cost. The cost estimate includes owner time and wear, not necessarily cash paid on a trip.

## 7.2 Snapshot and manual pricing

Store `quoteSnapshot` with `{calculatedAt, settingsVersion, settings, inputs, breakdown, algorithmVersion:1}`. Persist the calculation on the server using current settings with the requested version check; never trust client totals. A driver may revise a quote while it is an enquiry. Require snapshot loaded/additional distances to match enquiry distances; changing either distance invalidates the current snapshot and requires recalculation. After confirmation, quote data and agreed price stay unchanged even if vehicle settings change. Manual agreed price is valid without a snapshot; if below a saved break-even, return a warning, not a rejection. A zero-cost estimate may return zero; confirmation still requires a positive price.

## 7.3 Route history (P1; FR-012)

Derive directional `routeKey` as JSON-stringified pair of normalized pickup/drop areas: trim, lowercase, collapse whitespace. Match completed trips by owner, routeKey and loadCategory. Compute count, min, max, median (sort and average middle pair for even count, round to nearest paise) and last price by completedAt with `_id` tie-breaker. Flag fewer than three records as a small sample. Show no-history fallback to cost-based estimate; do not claim market pricing or acceptance-rate prediction. Exclude cancelled/enquiry trips.

# 8. Trip lifecycle and atomic financial updates

## 8.1 Trip state machine (FR-005, FR-007)

| Current state | Allowed next state | Guard |
| --- | --- | --- |
| enquiry | confirmed | Positive agreed price; valid customer and required trip data |
| enquiry | cancelled | No payments |
| confirmed | in_progress | Existing agreed price |
| confirmed | cancelled | No recorded payments |
| in_progress | completed | Set completedAt from server clock |
| completed / cancelled | none | Terminal in P0 |

State changes use compare-and-set: find/update filter includes `_id`, `userId`, current status and expected `version`; cancellation adds `paidPaise:0`. Increment version on each mutation. Return 409 for stale state/version and 404 if the owner-scoped document does not exist. Delete only an enquiry with `paidPaise:0` and empty payments, using version and owner predicates. No reset, refund or payment correction in P0.

## 8.2 Atomic append of payment (FR-014–017)

Payment entries are embedded specifically to protect concurrent financial writes without a multi-document transaction. Scope request keys to owner and trip. Validate UUID, payment amount, mode and receipt time; only confirmed, in-progress and completed trips qualify. A payment date cannot be in the future. Atomic update performs all of the following in one operation:

```text
filter: _id, userId, status in allowed states,
        payments.requestKey != supplied key,
        paidPaise + amountPaise <= agreedPaise,
        payments array length < 1000
update: $push payments: validated entry;
        $inc paidPaise: amountPaise, version: 1;
        $set updatedAt: now
```

Implement cross-field and length guards via MongoDB `$expr` with `$add`, `$lte`, `$size` and `$lt`; use `findOneAndUpdate` returning the updated document. MongoDB re-evaluates the filter on competing writes. If it fails, fetch owner-scoped trip: 404 missing; same key + equal normalized amount/mode/date gives 200 replay; same key + different payload gives 409; invalid state, cap or insufficient remaining balance gives 409. A cancellation and payment cannot both succeed in conflict: their atomic state and balance predicates enforce the invariant.

The UI generates one UUID per payment intent and retains it across retry after a network error. Once the server acknowledges success, clear the form and create a fresh key for the next intent. Do not use amount/date alone for deduplication: two genuine equal payments may occur.

# 9. Dashboard, reports and optional operations

## 9.1 Time boundaries and formulas (FR-020–023)

Convert `YYYY-MM` into IST midnight at start of month and next month, then to UTC; use `[start,end)` in MongoDB. Store and query Date values; format with `Intl.DateTimeFormat` using Asia/Kolkata. IST has UTC+05:30 for this project; e.g. December 2026 starts `2026-11-30T18:30:00Z` and ends `2026-12-31T18:30:00Z` (exclusive).

| Metric | Query / calculation |
| --- | --- |
| Revenue | Owner + completed status + completedAt window; sum agreedPaise |
| Collections | Owner + matching embedded payment dates; unwind payments then filter paidAt again; sum amountPaise (includes advances) |
| Expenses | Owner + expenseAt window; sum amountPaise, once per expense |
| Operating surplus | Revenue − expenses; not accounting profit |
| Cash surplus | Collections − expenses; assumed cash outflows |
| Completed trip count | Count same revenue cohort |
| Current dues | All dates, completed and paidPaise < agreedPaise; sum difference |

Use independent aggregation pipelines to avoid multiplying totals through joins. Use customer lookups only after owner-scoped grouping and require matched customer owner. Daily charts group by IST date; fill absent days with zero. Expense categories sum to expense total. Rank customers and directional routes by completed revenue, use deterministic ties. For ranked subsets show totals separately, not as if all revenue is included. Summary includes upcoming confirmed trips sorted ascending (scheduledAt >= now) and a bounded recent activity list from trip updates, payments and expenses, ordered by recorded timestamps. Recent activity is not an immutable audit log.

Dues endpoint groups all outstanding completed trips by customer, sorts descending by outstanding amount then customer ID, and paginates groups; return overall dues total separately. Customer detail calculates all-time revenue, collections (including advances) and completed-trip dues independently. Reports use separate reads: during concurrent edits the next refresh reconciles totals; no transactional point-in-time report guarantee in P0.

## 9.2 P1 feature implementation notes

Duplicate a prior trip as a fresh enquiry with a new schedule, current owner and no payments, price snapshot or completed timestamps. Overlap condition: existing start < proposed end AND existing end > proposed start; confirmed/active only, exclude current trip; warning, not block. WhatsApp parser extracts candidate phone and HTTP(S) map links from bounded pasted text; do not fetch links or infer locations/distances. Share a user-reviewed quote through a prefilled WhatsApp link; no automated send. Vehicle reminder status is based on IST date, overdue if before today, upcoming if within 30 days inclusive; no notification service.

# 10. Security, validation and error handling

## 10.1 Authentication and authorization (NFR-004)

- Register with normalized email and password (12–128 characters proposed). Hash asynchronously with Node `crypto.scrypt`, random per-user salt (at least 16 bytes) and compare fixed-length hashes with `timingSafeEqual`. Use a dummy hash verification for unknown email to reduce timing differences. Never log secrets or return password fields.
- On successful login issue 32 random bytes as an opaque token; hash with SHA-256 for storage. Set `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in HTTPS production, and matching max age. Rotate token on login; delete current session at logout. Return generic 401 for wrong credentials. Limit login/register requests by IP and normalized email using a bounded in-memory limiter; document single-process limitation.
- Enforce exact expected Origin on browser mutations (register/login included); authenticated mutations also require `X-CSRF-Token` matching the session. Use same-origin deployment, no wildcard CORS. Reject missing/untrusted Origin for browser mutation routes; tests supply the configured origin. Session and CSRF tokens never enter localStorage or logs.
- Scope every query/update/aggregation to `userId`; validate related IDs likewise. Return 404 for other owners' resource IDs. Build MongoDB filters from validated primitive values, never pass raw request objects into query operators. Limit JSON body to 64 KB, strings and paging; escape search regex; render text with React's normal escaping, no raw HTML. Set security headers, use HTTPS in production, and keep secrets outside Git.

## 10.2 Error contract

```json
{"error":{"code":"VALIDATION_ERROR","message":"Check the input.",
          "fields":{"mileageKmpl":"Must be greater than zero."}}}
```

| HTTP status | Example code / meaning |
| --- | --- |
| 400 | VALIDATION_ERROR, INVALID_ID, INVALID_FILTER, malformed JSON |
| 401 | AUTH_REQUIRED, INVALID_CREDENTIALS, SESSION_EXPIRED |
| 403 | CSRF_INVALID, ORIGIN_NOT_ALLOWED |
| 404 | NOT_FOUND (including inaccessible records) |
| 409 | DUPLICATE_CUSTOMER, EMAIL_EXISTS, VERSION_CONFLICT, INVALID_TRANSITION, OVERPAYMENT, IDEMPOTENCY_CONFLICT, PAYMENT_LIMIT |
| 413 / 429 | PAYLOAD_TOO_LARGE / RATE_LIMITED |
| 500 / 503 | INTERNAL_ERROR / DATABASE_UNAVAILABLE; generic public message |

Central error middleware maps domain errors and MongoDB duplicate-key errors; log request ID, method, route, duration and sanitized error code, not request bodies, phones or passwords. React shows field-level errors or retry guidance; retains unsaved forms and never displays a successful payment until confirmed. Use production-safe error responses and terminate gracefully on shutdown.

# 11. Repository structure and runtime configuration

## 11.1 Project layout

```text
HaulBook/
  client/
    src/
      pages/        Dashboard, Trips, TripForm, TripDetails,
                    Customers, CustomerDetails, Pricing, Payments,
                    Expenses, Vehicle, Reports, Login, Register
      components/   Layout, FormField, Status, Money, Chart, Dialog
      context/      AuthContext
      services/     api.js
      utils/        format.js, dates.js
      styles/       base.css, layout.css, components.css
      App.jsx, main.jsx
    package.json, vite.config.js, index.html
  server/
    src/
      config/       env.js, db.js, indexes.js
      routes/       auth, customers, trips, pricing, expenses,
                    vehicle, dashboard, reports
      controllers/  HTTP mapping (one per domain)
      services/     auth, pricing, trips, payments, reporting
      repositories/ collection access and scoped queries
      middleware/   auth, csrf, validate, errors, rateLimit
      utils/        money.js, dates.js, normalize.js, errors.js
      app.js        Express factory (inject database for tests)
      server.js     startup, index init, graceful shutdown
    tests/          unit/, integration/, fixtures/
    scripts/        seed.js
    package.json, .env.example
  docs/             SRS.md, SDD.md, UI-UX.md, TEST-PLAN.md,
                    CODE0-LOG.md, screenshots/
  README.md, .gitignore
```

Use React Hooks/Context and a lightweight native History API navigation wrapper (or hash-based routes for the MVP); no added routing/state package. Keep the native Fetch client centralized: JSON parsing, CSRF header, 401 handling and normalized errors. Server `app.js` exports the application without listening so tests can bind an ephemeral port. Client forms use local state; re-fetch server totals after writes, no optimistic financial updates.

## 11.2 Configuration and run contract

`server/.env.example`: `MONGODB_URI`, `MONGODB_DB=haulbook_dev`, `PORT=4000`, `APP_ORIGIN=http://localhost:5173`, `NODE_ENV=development`; tests use a separate explicitly named database. Use supported Node LTS with built-in `--env-file` (document and verify exact version during setup). `npm ci` in each directory after lockfiles exist; `npm run dev` for both, `npm test` in server, `npm run build` in client. In production configure APP_ORIGIN to deployed HTTPS origin, serve `client/dist` through Express and run server start script. Never commit `.env`, node_modules, real data, session dumps or private screenshots. No Docker, cloud services or deployment platform required to run locally.

# 12. Verification and implementation readiness

## 12.1 Traceability matrix (SRS test IDs retained)

| SRS test | Design coverage / proposed verification |
| --- | --- |
| TC-001 / FR-001–002 | Auth routes; cookie, CSRF, expiry, owner isolation, logout; two synthetic users |
| TC-002 / FR-003–004, 006–007 | Customer duplicate; enquiry CRUD, search, combined filters; protected deletion and foreign customer |
| TC-003 / FR-005 | Transition table; invalid skip; stale version; cancellation vs payment race |
| TC-004 / FR-009–011 | Unit-test SRS INR 1060/1325/1500 example; zero mileage; limits; rounding; immutable snapshot; below-cost warning |
| TC-005 / FR-014–017 | Advance, partial, full, overpayment, same/different key replay; two competing INR 700 payments against INR 1000 remaining (only one succeeds) |
| TC-006 / FR-018–019 | Expense CRUD, linked/general totals, invalid association, cancelled-trip expense retained |
| TC-007 / FR-020–023 | Seeded reconciliation, empty dataset, IST month boundary, payment received in later month, customer and route sums |
| TC-008 / NFR-001–008 | Clean install, 360px and desktop, keyboard, contrast, security/error paths, local dashboard target under 1s with 1000 seeded trips |
| TC-009 / FR-008, 012–013, 024 | Conditional P1: duplication, overlap, route history/median, parser/share and reminder dates |

Use `node:test` and `node:assert/strict` for pure services; integration tests start an Express instance and use native Fetch against a real dedicated MongoDB test database. Refuse to run destructive fixtures unless DB name has a test suffix; close server and database connections after tests. No mock can prove atomic database behavior: run concurrency tests against MongoDB. Record actual pass/fail and timing in TEST-PLAN.md. Manual demo: register → set vehicle → create customer → quote → confirm → start → complete → partial payment → expense → dashboard and dues.

## 12.2 Implementation sequence and gates

| Stage | Exit criterion |
| --- | --- |
| 1. Foundation | Repo, config, indexes, auth and owner isolation pass |
| 2. Core services | Customer/trip lifecycle, quote snapshot and pure calculations pass |
| 3. Finance | Atomic payments, expenses, dues and report reconciliation pass |
| 4. Interface | Responsive screens, end-to-end core workflow and error states work |
| 5. Submission | P0 tests pass; README, screenshots/demo, setup, limitations and genuine Code0 log ready |

Use Code0 for 3–5 actual activities: schema/index review, pricing edge cases, payment atomicity review, validation/security debugging and test coverage. Log prompt/task, accepted or rejected changes, independent check and observed result; do not invent activities. P1 begins only after P0 is stable. Remaining decisions: validate driver workflow, validate input caps, and record actual Node/MongoDB versions and test environment. No implementation, deployment or performance result is claimed by this design.
