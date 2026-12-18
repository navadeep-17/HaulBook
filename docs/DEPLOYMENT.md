# Production deployment

HaulBook uses one origin: Express serves `client/dist` and `/api`; a TLS proxy exposes the public HTTPS URL. No infrastructure has been provisioned and no live deployment is claimed. Local verification used Node 26.15.0, npm 11.21.3 and MongoDB 8.0.40.

## Build and start

Keep client and server as sibling directories. From the repository root:

```sh
npm --prefix server ci
npm --prefix client ci --include=dev
npm --prefix client run build
npm --prefix server start
```

Run the last command with the following environment supplied by the host's secret/configuration manager. The start script does not load the development `.env`. Include `client/dist` in the deployment artifact. Vite is needed at build time only.

| Variable | Production value |
| --- | --- |
| NODE_ENV | `production` |
| PORT | Host-assigned integer port, 1–65535; required |
| HOST | `0.0.0.0` (production default) for hosted container routing; `127.0.0.1` for a same-machine proxy; `::` also supported |
| MONGODB_URI | Secret hosted MongoDB connection URI, normally `mongodb+srv://…` for Atlas; never commit a real value |
| MONGODB_DB | Dedicated application database, e.g. `haulbook_prod`; reserved names, `_test` suffix, `haulbook_dev` and `haulbook_demo` are rejected |
| APP_ORIGIN | Exact public HTTPS origin, e.g. `https://haulbook.example`; no path or wildcard |
| TRUST_PROXY | Optional comma-separated proxy IPs/CIDRs verified for the hosting platform; empty means no trust |

For Atlas or another hosted MongoDB, provision a dedicated application user with read/write and index creation rights for this database only. Restrict network access to the application's egress addresses or private network. Use TLS and normal certificate validation; do not use invalid-certificate bypass options. Keep credentials in host secrets, separate from client build variables. Configure backups and verify restoration before storing business data.

## HTTPS and reverse proxy

Terminate TLS at the hosting platform or reverse proxy. Preserve paths, cookies and the browser's Origin header; rewrite forwarded headers at the trusted edge. Route UI and API through the same hostname. Secure HTTP-only SameSite cookies are enabled in production, regardless of forwarded protocol. Mutations still require exact Origin and session CSRF validation.

Set `TRUST_PROXY` only to the actual proxy addresses/networks, never a guessed range. Boolean trust, hop counts and `/0` are rejected. Keep the Node listener unreachable directly from the public internet when trusting proxy headers. Without proxy trust, authentication rate limits use the socket peer and proxied visitors share its quota. With correct trust, Express resolves the client IP through trusted proxies. Rate-limit counters are process-local: begin with one Node instance; distributed abuse protection is a separate scaling requirement.

## Startup and operational checks

Startup parses configuration, connects to MongoDB and initializes indexes before listening on HOST/PORT. Check `/api/health` (200 when ready, 503 when the database is unavailable), `/`, a built hashed asset and `/previews/quote-desktop.png`. Unknown API routes return the documented JSON error contract. Missing static assets return 404.

Client navigation uses hash routes: refresh `/#/reports` or `/#/trips` after signing in to restore the session. The server receives `/`; no arbitrary-path SPA catch-all is required. Send SIGTERM to drain HTTP and close MongoDB; the shutdown has a ten-second deadline. Allow an appropriate termination grace period on the host.

Before announcing a public URL, verify the real TLS certificate chain, cookie transport, registration/login/logout, authenticated route refresh, CSRF rejection, Origin rejection, trusted proxy/client IP behavior, health monitoring and backup restoration. These hosting-specific checks remain pending.

## Data isolation and demonstration

Keep development, random guarded test, demonstration and production databases separate. Tests deliberately connect to loopback MongoDB and create `haulbook_<random>_test` databases; they do not use a production URI from the environment. CI runs a disposable MongoDB service.

The demo seeder accepts only `haulbook_demo`, refuses production mode and accepts only a local `mongodb://localhost`, `127.0.0.1` or `[::1]` URI with an optional port. Credentials, query options, remote hosts and SRV demo URIs are refused before any reset. Use [DEMO.md](DEMO.md) locally. Do not publish its known synthetic credentials as a shared public account, seed production or expose real customer records in screenshots.

## Reproduce local release checks

```sh
npm --prefix server test
npm --prefix client run build
node server/scripts/production-smoke.mjs
BATCH9=1 NODE_ENV=test node server/scripts/browser-qa.mjs
git diff --check
```

Tests/browser QA require MongoDB at 127.0.0.1:27017. Browser QA also requires macOS Chrome and free ports 4000/5173. The production smoke starts its own ephemeral mongod on another port and a production server with an assigned port and wildcard host. It verifies static assets/previews, hash-route entry, health/errors, security headers, Origin/CSRF, secure cookie attributes, logout and SIGTERM, then stops both processes. It leaves its synthetic database directory in the system temporary directory. This loopback HTTP check verifies secure-cookie headers; it does not verify a live TLS connection.

## GitHub Actions

`.github/workflows/ci.yml` runs on pushes and pull requests to main with read-only contents permission, checkout/setup-node v7, Node 26, lockfile installs, MongoDB 8.0, readiness checks, all server tests, frontend build and whitespace validation. Tests use their existing UUID-named guarded databases on the isolated service. No deployment credentials are needed. Local YAML assertions, readiness, isolated offline lockfile installs, tests and build passed; the hosted Linux job has not run. Action versions were checked against the official [checkout](https://github.com/actions/checkout) and [setup-node](https://github.com/actions/setup-node) documentation. Review the first hosted run after publication; no push is part of this batch.
