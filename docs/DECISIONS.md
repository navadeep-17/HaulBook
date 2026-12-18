# Approved implementation decisions

These choices apply to the implemented P0 baseline and the explicitly approved extensions below.

| ID | Decision |
| --- | --- |
| SPEC-01 | Register with a trimmed lowercase email and a 12–128 character password. Sign in separately. |
| SPEC-02 | Accept negotiation buffers from 0 through 10,000 basis points inclusive. |
| SPEC-03 | Follow SDD §7.1. Round components to nearest paise, round target up to paise, then opening up to ₹50. Preserve exact multiples. |
| SPEC-04 | Show daily IST values within the selected calendar month, including zero days. |
| SPEC-05 | Allow positive quotedPaise in versioned enquiry edits. Keep the price actually quoted separate from the suggestion and agreed price. |
| SPEC-06 | Use server/src/utils/validate.js for common bounds. Reject overlong fields without truncation. |
| SPEC-07 | Scope payment keys to owner and trip. Identical normalized retries return the original receipt and current totals. Changed payload returns 409. |
| SPEC-08 | Use paginated trip searches by eligible status. Recheck eligibility on the server at write time. |
| SPEC-09 | Return data, optional meta (page, limit, total), and optional warnings (array of code and message objects, e.g. BELOW_COST). Errors follow SDD §10.2. Public users contain id, name and email. Sort customers by name ascending, trips by schedule descending, expenses by business date descending, then _id ascending. Use SDD §9 for reporting ties and ascending normalized keys for equal rankings. |

Batch 3 extends the SDD receipt with optional reference (80 characters) and note (500). Empty values are omitted. A replay compares normalized reference, note, UTC receipt time, method and integer amount. The dues endpoint returns paginated customer groups under data, pagination under meta, and the all-page total in totalPaise.

M10 shows up to eight upcoming confirmed trips and eight recent records across trip updates, receipt entries and expenses. Recent records use recording or update time. Equal timestamps sort by type then identifier. Reports rank the top five customers and five normalized directional routes by completed revenue, with the displayed subtotal alongside overall revenue. Customers tied on revenue sort by lowercase name then identifier. Route ties sort by directional key.

M11 serves the built client from Express in production. A same-tab payment recovery marker stores only the opaque receipt request UUID under a trip-specific sessionStorage key. Financial inputs and credentials stay out of browser storage. On return the app checks server receipt history for that key. A matching receipt requires acknowledgment before a new payment. When the key is absent from history the driver can re-enter the original details and retry using that key. If storage is unavailable or the tab has closed, review trip history and the current balance before entering another payment.

Batch 7 is an approved extension: [Smart Trip Assistant specification](SMART-TRIP-ASSISTANT.md). Original SRS/SDD/UI-UX v1.0 remain unchanged.

| ID | Extension decision |
| --- | --- |
| STA-D01 | Retain SDD directional route + load-category matching. Statistics describe the latest 100 valid completed trips, with a truncation flag and five recent links. Fewer than three is a small sample; no predictions. Median rounds an even pair to nearest paise. |
| STA-D02 | Read-only evaluation/comparison endpoints use the existing pricing engine and reviewed settings version. Margin uses surplus divided by offered revenue, rounded to basis points, ties away from zero. Positive offers only; zero has undefined margin. |
| STA-D03 | Extend quote PUT with optional boolean `selectScenario`. True explicitly saves distances and recomputed snapshot in one owner/status/version-guarded update. False/default retains the original distance-match requirement. This deliberately extends SDD §7.2 without weakening confirmed-trip locks. |
| STA-D04 | Trip performance distinguishes estimated economic cost from recorded cash expenses. No actual economic cost is collected; no comprehensive actual-cost variance or guaranteed net profit is claimed. Planned distance must be present and positive for revenue/km. |

## Batch 9 release decisions

- M13 uses the existing hash navigation: `/` is public; protected dashboard routes and session restoration retain their existing behavior. Public previews are authentic synthetic captures, not live business records.
- M14 implements the sharing portion of optional FR-013 under explicit Batch 9 authorization. For enquiries, positive persisted `quotedPaise` takes precedence over snapshot opening price (SPEC-05); the fallback is explicitly labelled Estimated quotation. Confirmed, in-progress and completed trips use only `agreedPaise`. Cancelled or unpriced trips return a conflict. No financial calculation or stored snapshot is changed by sharing.
- Messages use an explicit customer-safe field list, sanitize control characters and encode the URL. International numbers require an explicit `+` or `00` prefix, 8–15 digits and a nonzero first digit after formatting removal. This is syntax validation, not verification of country allocation, ownership or WhatsApp registration. Existing Indian-number customer CRUD rules remain unchanged; unsafe/missing numbers get a recipient chooser. No message is sent by the app.
- M15 keeps the existing fixture's fixed loopback connection and UUID `_test` database guards. CI provides a dedicated disposable MongoDB service; it does not accept arbitrary database credentials. Supported action majors are v7, verified against their official repositories. Hosted execution remains pending.
- M16 binds production to the host-assigned port on `0.0.0.0` by default, permits a loopback override and trusts no proxies unless explicit IP/CIDR configuration is supplied. Secure cookies still depend on production mode and exact Origin/CSRF checks remain authoritative. Demo reset now refuses remote/credential-bearing URIs before connection and only accepts the dedicated local database.
