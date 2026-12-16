# HaulBook

A business management dashboard for independent
goods-vehicle owner-drivers.

## Project status

Currently under development.

## Technology stack

- MongoDB
- Express.js
- React.js
- Node.js
- JavaScript and CSS

## Planned features

- Trip and customer management
- Personalized quotation assistant
- Payments and outstanding dues
- Expense management
- Vehicle settings
- Business dashboard and reports

## Project documentation

- [Software Requirements Specification](docs/SRS.md)
- [Software Design Document](docs/SDD.md)
- [UI/UX Design Specification](docs/UI-UX.md)
- [Test Plan](docs/TEST-PLAN.md)
- [Code0 Development Log](docs/CODE0-LOG.md)

## Batch 1 local setup

Account registration, sign-in, session restoration, sign-out and a protected landing page are implemented. Business features listed above are pending.

Use local MongoDB on 127.0.0.1:27017. Tested versions and compatibility details are in [the verification record](docs/TEST-PLAN.md). From the repository root on macOS or Linux run the following for a fresh checkout.

```sh
npm --prefix server ci
npm --prefix client ci
test -e server/.env || cp server/.env.example server/.env
npm --prefix server run dev
```

In another terminal run `npm --prefix client run dev`. Open http://localhost:5173/ using this exact origin. The Vite proxy targets 127.0.0.1:4000. Run `npm --prefix server test` and `npm --prefix client run build` for verification.

1. Open #/dashboard while signed out. Check that the sign-in form appears.
2. Choose Create account and enter a synthetic name, an unused example.org address and a unique 12–128 character password. Registration returns to sign-in.
3. Sign in and refresh. Verify the name and email persist and no financial data appears.
4. Sign out and revisit #/dashboard. Sign-in must be required again.
5. At 360px, 768px and desktop widths, check navigation, visible keyboard focus, password visibility and validation messages.

Authentication limits are process-local, shared between registration and login, with 50 requests per IP and 10 validated attempts per normalized email per 15 minutes. Sessions expire after seven days. Production requires an HTTPS APP_ORIGIN and injected environment variables for `npm --prefix server start`. Production hosting of the built client remains pending.

See [approved engineering decisions](docs/DECISIONS.md).
