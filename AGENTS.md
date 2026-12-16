# HaulBook — Engineering Instructions

## Project overview

HaulBook is a mobile-first business management dashboard for independent goods-vehicle owner-drivers, developed for the Frigga Cloud Software Developer Intern technical assessment.

## Source of truth

Read these documents before implementing or modifying features:

- `docs/SRS.md`
- `docs/SDD.md`
- `docs/UI-UX.md`

Follow their functional requirements, business rules, API contracts, database design, visual specifications and acceptance criteria.

If contradictions exist, report them before making significant design decisions.

## Technology constraints

Use only:

- MongoDB
- Express.js
- React.js
- Node.js
- JavaScript
- Plain CSS

Permitted supporting tools:

- Official MongoDB Node.js driver
- Vite
- Native Fetch API
- React Hooks and Context
- Node.js built-in modules
- Node.js built-in test runner

Do not introduce Mongoose, Tailwind CSS, Axios, Redux, Next.js, TypeScript, React Router, external AI APIs, additional databases or unnecessary dependencies.

## Architecture

Follow the modular monolith architecture defined in the SDD.

Maintain separation between:

- Routes
- Controllers
- Services
- Repositories
- Middleware
- Configuration
- Utilities

Keep frontend pages, reusable components, state management and API services separated.

## Business rules

- Store monetary values in integer paise.
- Perform authoritative financial calculations on the backend.
- Embed payment records in trip documents as specified.
- Prevent duplicate payments and overpayments atomically.
- Maintain independent trip and payment lifecycles.
- Preserve historical quotation snapshots.
- Scope business records to the authenticated owner.
- Validate every external input.
- Use the documented API response and error contracts.

## Security

- Use server-side sessions and secure HTTP-only cookies.
- Hash passwords using Node.js Crypto.
- Implement CSRF protection and origin validation.
- Never expose passwords, session tokens or private environment variables.
- Never commit `.env`, credentials or real customer data.
- Use synthetic data for demonstrations and tests.

## UI requirements

- Follow the UI/UX specification.
- Prioritize mobile-first responsive layouts.
- Use plain CSS and reusable React components.
- Provide loading, empty, success and error states.
- Keep interactions simple for non-technical drivers.
- Do not display mock financial data as actual application data.

## Testing

- Use Node.js built-in testing tools.
- Test core business logic and API workflows.
- Use a dedicated test database.
- Never delete development or production data during tests.
- Verify frontend production builds.
- Document actual test results and known limitations.

## Development workflow

- Inspect existing files before modifying them.
- Implement P0 requirements before optional P1 features.
- Work in small, independently verifiable milestones.
- Avoid unrelated refactoring and scope expansion.
- Explain important implementation decisions.
- Report changed files, executed commands and test results.
- Clearly distinguish completed features from pending work.
- Do not fabricate test results or Code0 activity records.
- Do not commit or push without explicit approval.

## Assessment compliance

Code0 is a mandatory AI development tool for this assessment. Preserve opportunities for genuine Code0-assisted development and independent verification.

Do not claim Code0 was used for any activity unless it actually occurred.

The final application must be functional, maintainable, understandable and reproducible from its public GitHub repository.