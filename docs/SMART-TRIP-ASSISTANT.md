# Smart Trip Assistant — approved Batch 7 extension

The user's Batch 7 request approves this extension to SRS/SDD/UI-UX v1.0. Those versioned baselines remain unchanged. Drivers need to evaluate a counteroffer, compare travel allocations and review their own completed work without confusing estimates with cash expenses.

| ID | Requirement and acceptance |
| --- | --- |
| STA-01 | Evaluate a positive integer-paise offer against a recomputed quote at the reviewed settings version. Below cost, cost-inclusive/below target, and target-inclusive classifications; no writes. ₹1,200 against ₹1,060 cost gives ₹140 surplus and 11.67% margin. |
| STA-02 | Match normalized directional route **and load category**, retaining FR-012. Use the latest 100 valid completed owner trips; report sample size, truncation, min/median/max, five recent links and completion dates. Empty and fewer-than-three samples are explicitly labelled. |
| STA-03 | Compare A/B through the existing calculation service; show server-calculated differences. Explicit selection can atomically replace enquiry distances and the recomputed snapshot under the existing version checks. Ordinary quote saves still require matching distances. No agreed-price or lifecycle changes. |
| STA-04 | Completed details show saved estimated economic cost, revenue, collected, outstanding, linked expenses, recorded-expense surplus and revenue per stored planned km. Missing snapshot/distance displays unavailable. General expenses never enter this view. |

Architecture: shared route normalizer; bounded owner-scoped history repository; assistant service for offer/comparison/history and performance service for detail projection. Existing controllers and authentication/Origin/CSRF middleware apply. One additional route-history index supports equality filters and completion-date ordering. No dependencies or external services added.

Financial definitions: component rounding and target/opening calculations stay in `calculateQuote`. Offer surplus = offer − estimated cost; margin = surplus / offer, rounded to nearest basis point with integer arithmetic (ties away from zero). Target difference = offer − target. Even-sample median rounds the middle-pair average up to a whole paise. Recorded-expense surplus = agreed revenue − trip-linked cash expenses; it is not net profit. Revenue/km uses planned loaded + additional distance and nearest-paise rounding. No comparable actual economic-cost dataset exists, so no estimated-versus-actual profit/variance is invented.

UI: extend Pricing with offer evaluation, route history and a second scenario; completed detail gains a performance card. Keep existing navigation, forms, loading/error/retry behavior and confirmation/below-cost acknowledgment. Each booking must cover its allocated travel and expenses; a return booking is not free travel. History is descriptive and cannot predict future acceptance.

Limits: history is a latest-100 sample, not all-time statistics; different loads/distances/conditions can still differ within a category. Separate reads are not a transactional financial report. Manually recorded expenses may be incomplete. Estimates use current settings; saved snapshots retain their original rates. Other P1 features remain out of scope.

Verification and API details are maintained in TEST-PLAN.md and API.md. Genuine independent Code0 review is pending; no Code0 activity is claimed.
