# Batch 8 — before and after

Authentic Chrome captures from disposable synthetic test databases on 17 December 2026. Before images were captured before application edits; after images show the same workflow with the refined UI. Viewports are 390 × 800 (mobile) and 1280 × 800 (desktop). These are viewport captures, not mockups; scroll for content below the captured area in the live app. Amounts reflect the workflow stage (the final dashboard follows expense editing/deletion, while completed-trip captures show the ₹850 reference expenses).

| Screen | Mobile before | Mobile after | Desktop before | Desktop after |
| --- | --- | --- | --- | --- |
| Dashboard | [Before](before/dashboard-390.png) | [After](after/dashboard-390.png) | [Before](before/dashboard-1280.png) | [After](after/dashboard-1280.png) |
| Trips | [Before](before/trips-390.png) | [After](after/trips-390.png) | [Before](before/trips-1280.png) | [After](after/trips-1280.png) |
| New enquiry | [Before](before/trips-new-390.png) | [After](after/trips-new-390.png) | [Before](before/trips-new-1280.png) | [After](after/trips-new-1280.png) |
| Calculated quote | [Before](before/quote-390.png) | [After](after/quote-390.png) | [Before](before/quote-1280.png) | [After](after/quote-1280.png) |
| Standalone pricing | [Before](before/pricing-390.png) | [After](after/pricing-390.png) | [Before](before/pricing-1280.png) | [After](after/pricing-1280.png) |
| Completed trip | [Before](before/completed-trip-390.png) | [After](after/completed-trip-390.png) | [Before](before/completed-trip-1280.png) | [After](after/completed-trip-1280.png) |
| Final trip state | [Before](before/trip-detail-390.png) | [After](after/trip-detail-390.png) | [Before](before/trip-detail-1280.png) | [After](after/trip-detail-1280.png) |
| Customers | [Before](before/customers-390.png) | [After](after/customers-390.png) | [Before](before/customers-1280.png) | [After](after/customers-1280.png) |
| Customer detail | [Before](before/customer-detail-390.png) | [After](after/customer-detail-390.png) | [Before](before/customer-detail-1280.png) | [After](after/customer-detail-1280.png) |
| Dues | [Before](before/payments-390.png) | [After](after/payments-390.png) | [Before](before/payments-1280.png) | [After](after/payments-1280.png) |
| Expenses | [Before](before/expenses-390.png) | [After](after/expenses-390.png) | [Before](before/expenses-1280.png) | [After](after/expenses-1280.png) |
| Vehicle settings | [Before](before/vehicle-390.png) | [After](after/vehicle-390.png) | [Before](before/vehicle-1280.png) | [After](after/vehicle-1280.png) |
| Reports | [Before](before/reports-390.png) | [After](after/reports-390.png) | [Before](before/reports-1280.png) | [After](after/reports-1280.png) |
| Registration | [Before](before/register-390.png) | [After](after/register-390.png) | [Before](before/register-1280.png) | [After](after/register-1280.png) |
| Missing route | [Before](before/missing-390.png) | [After](after/missing-390.png) | [Before](before/missing-1280.png) | [After](after/missing-1280.png) |

Additional after captures: [new customer mobile](after/customers-new-390.png), [new customer desktop](after/customers-new-1280.png), [new expense mobile](after/expenses-new-390.png), [new expense desktop](after/expenses-new-1280.png). The assistant component captures in the parent gallery were refreshed during the same verification.

Reproduce current-state captures with `BATCH8_PHASE=after NODE_ENV=test node server/scripts/browser-qa.mjs` from the repository root. MongoDB on localhost:27017 and macOS Chrome are required; ports 4000 and 5173 must be free. The harness creates and cleans its own guarded random test database. Do not rerun `BATCH8_PHASE=before` on the refined code: the historical images should remain a record of the prior UI.
