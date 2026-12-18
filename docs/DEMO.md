# HaulBook demonstration guide

This script is designed for a two- to three-minute review. It uses synthetic records and shows how the application protects calculated prices and recorded money.

## Prepare

Start MongoDB, then create the isolated demonstration database:

```sh
cd server
DEMO_MONGODB_DB=haulbook_demo node scripts/demo-seed.mjs --reset
```

The script refuses any database name other than `haulbook_demo`, production mode and non-local MongoDB URIs. `DEMO_MONGODB_URI` may specify an optional local port only; do not point the seed at a hosted database. Never publish this known demo account as a shared public login. It prints synthetic credentials. To remove only this demonstration database, run:

```sh
mongosh haulbook_demo --eval 'db.dropDatabase()'
```

Run the client using the normal README command. Start the server against the same demo database (from the repository root):

```sh
MONGODB_DB=haulbook_demo npm --prefix server run dev
```

Sign in with the printed demo account. Existing seeded trips are historical examples; create a fresh enquiry for the complete quotation workflow below.

## Suggested sequence

1. Open the public landing page. Show Features and How it works, then Get started → registration → sign in (or sign in with the local demo account). Open the dashboard. Point out the selected-month cards, current all-date dues, upcoming trip and recent activity.
2. Open Customers and select Sunrise Furniture. Show the customer’s completed revenue, collections and current dues.
3. Open Trips and select the enquiry or create a fresh synthetic enquiry for a new route.
4. Open the price assistant from the enquiry. Enter 30 loaded km, 30 additional km, three hours and ₹100 extras. Explain the cost, target and opening quote.
5. Save the quotation. Open Preview sharing message and Copy quotation; show that internal costs and margins are absent. WhatsApp opens only on an explicit click and sending is manual; no message needs to be sent for this demo. Confirm at ₹2,400 and reopen the preview: it now says Agreed fare rather than the earlier ₹1,500 estimate. Show the saved snapshot.
6. Record a ₹500 advance from the trip detail. Explain that the receipt is embedded in the trip and the balance is returned by the server.
7. Start the trip, add a ₹600 fuel expense, and complete the trip.
8. Record a ₹1,000 partial payment. Open Dues and show the remaining balance grouped under the customer.
9. Record the final balance. Return to the dashboard and Reports. Explain that revenue follows completion time, collections follow receipt time and expenses follow expense time.
10. Open the monthly report and show the daily table, category reconciliation and directional route ranking.

## Engineering points to mention

- Prices are integer paise and quotation totals are recomputed by the backend.
- Confirmed route and agreed-price fields are protected by trip state and version predicates.
- Payment insertion is one conditional MongoDB update. A repeated request key returns the original receipt, while a changed payload conflicts.
- Dashboard and reports use real owner-scoped records. Empty data displays zero values only after a successful API response.
- The application uses one vehicle per owner and no external distance, payment or messaging service.

## Smart Trip Assistant walkthrough

1. Create an enquiry for **North Market → South Depot**, Furniture, 30 loaded km + 30 additional km. Use mileage 12, diesel ₹96/L, wear ₹3/km, time ₹100/hour, fixed ₹0, margin 20%, buffer 10%.
2. Calculate with three hours and ₹100 extras. Verify fuel ₹480, wear ₹180, time ₹300, break-even ₹1,060, target ₹1,325 and opening ₹1,500.
3. Evaluate ₹1,200: ₹140 estimated surplus, 11.67% margin, ₹125 below target. Try ₹1,060 and ₹1,325 to show inclusive boundaries. Nothing is saved by evaluation.
4. In scenario B change additional distance to zero, retaining the other values. Compare ₹730 cost, ₹912.50 target and ₹1,050 opening with A. Explain that another booking must cover its own allocated travel; this is not a free return trip.
5. Explicitly select B to save its distances/snapshot, or keep A using Save quote to enquiry. Review the stored distances. For the reference 60-km performance example retain A.
6. Confirm at ₹2,400, start, add linked expenses ₹600 fuel + ₹150 toll + ₹100 loading, and complete. With ₹1,500 collected, performance shows ₹900 outstanding, ₹850 recorded expenses, ₹1,550 surplus and ₹40 per planned km. Explain why recorded-expense surplus differs from economic profit.
7. Open standalone Pricing and find the same route/load. Show the recent completed trip link and small-sample warning. Reverse the route to demonstrate separate history. Historical trips without snapshots show “No saved estimate.”

Reproduce the automated synthetic walkthrough and eight new screenshots from the repository root with `NODE_ENV=test node server/scripts/browser-qa.mjs` (local MongoDB on port 27017; macOS Chrome installed; ports 4000/5173 free). It creates and cleans its own guarded random test database; it does not depend on or alter the demo database.

For the landing → registration → saved quote → clipboard → agreed fare regression and current captures, run `BATCH9=1 NODE_ENV=test node server/scripts/browser-qa.mjs`. It also verifies manual copy fallback and all eight viewport widths without sending a message.
