# KrishiQueue 4.0 — integrated research and operations pilot

Mobile-first farmer, retailer and administrator portal for stock-aware fertilizer reservation and queue optimization. **Academic software only; no official stock feed, payment, Aadhaar, subsidy or government transaction integration.** The default demo uses fictional data. Do not expose the demo publicly or collect real personal data without permission, a security review and appropriate institutional safeguards.

## Run locally (Node 22+, Windows PowerShell)

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open http://localhost:3000. Choose the farmer, retailer or admin demo account. Try voice search in English, Hindi or Marathi (compatible browser and permissions required). Search Urea, choose a centre, reserve a quantity, read the token or display its QR, then switch to retailer and verify the token, process the queue and complete collection. Admin can monitor inventory and compare four allocation algorithms using a seeded synthetic workload. Demo accounts use fictional queues and sample slots. Local state persists under `server/data/v2-demo.json`.

## Password-based account mode

Use **test-only** account data. Set `DEMO_MODE=false`, set `ADMIN_MOBILE` and `ADMIN_PASSWORD` (at least 10 characters) in the untracked `.env` and restart. Demo and account-mode storage are isolated. Sign in as admin, open Management, add centres with reference distance and optional coordinates, then create a retailer account assigned to a centre. Sign in as retailer, update physical stock. Sign out and register a farmer; choose a product and an upcoming date/window (IST, next seven days), then confirm. A single active reservation per product per farmer is allowed; capacity per slot is estimated from service duration. Assisted booking requires a registered farmer. Admin can disable non-admin accounts, open/close centres and resolve complaints. Farmer can update profile and submit complaints. Account registration does not verify ownership of the phone number; there is no OTP, password reset or external identity integration.

## MongoDB (optional)

Set `MONGODB_URI` to an Atlas or local replica-set connection string in `.env`. The V2 adapter stores centres (including inventory), bookings, audit events, users, sessions and complaints in separate namespaced collections, with a transactional revision lock. It requires MongoDB transaction support. This educational adapter loads the collections into memory and serializes operations; it is not appropriate for a high-scale production deployment. Local JSON mode is single-process only. Existing V1 demo state is not migrated automatically. No live MongoDB verification was possible in this environment.

## Test and production-style local build

```powershell
npm test
npm run build
npm start
```

The source includes 17 Node tests for domain and API behavior. Full dependency installation and browser integration were not verified in the build environment because the npm registry was unreachable. The PWA service worker is registered only in the production frontend build; run `npm run build` and `npm start` to try app-shell caching. The service worker does not cache authenticated API responses. Offline while a session is open, requests can be stored locally and reviewed/retried with the same request ID; they are not confirmed until server acknowledgement. After offline reload, sign-in and fresh stock require reconnection. No background sync or guaranteed offline speech recognition. QR uses browser camera BarcodeDetector when supported, and manual token entry always works; camera and actual microphone tests remain pending. Location permission is optional, kept only in browser memory, and computes straight-line distances when centre coordinates exist; otherwise reference distances are displayed. Map/routing service not included. SSE event invalidation plus polling refreshes queues; SSE is single-server and sends no personal data. No SMS or paid AI dependencies.

## Safety and deployment

By default server binds to localhost. Public binding requires account mode and HTTPS secure cookies (`HOST=0.0.0.0`, `COOKIE_SECURE=true`, `PUBLIC_HOST` equal to the externally visible host). This safeguard does not establish production readiness. Before public deployment, test Mongo transactions and concurrent traffic, add phone verification and password recovery, strengthen rate limiting and session revocation, add security monitoring, backups, privacy notices and official eligibility rules, complete accessibility and field testing. The project has not been deployed. Never put credentials in GitHub; `.env` is ignored. Account-mode data requires its own approval process.

## Research

The reproducible simulator compares nearest, shortest queue, most stock and weighted ranking on identical synthetic workloads. Measures fulfilment, unallocated requests, mean wait and travel among allocated requests, and utilization. Results are simulation data only. The weighted score is a proposed baseline, not a validated novel algorithm. No claims of actual field improvements. Study the assumptions, repeat seeds, and validate with consented field observations for the IEEE-format paper.

## Repository

Development branch: `feature/production-v4`. V3 remains on `feature/research-v3`. V2 remains on `feature/complete-platform`. Review changes before merging into `main`. Existing V1 branch remains available. See `VERIFICATION.md` and `ROADMAP.md`.

## V3 additions

Farmer: stock availability watch (online check, not a booking), collection-window availability, cost-based recommendation. Admin: aggregate stock-watch demand and six-policy, four-scenario multi-seed experiments with CSV export and equity metric. ETA uses recent completed service history with configured fallback. See [RESEARCH-V3.md](RESEARCH-V3.md) and [V3-TEST-RESULTS.txt](V3-TEST-RESULTS.txt). Six new module tests passed locally; integrated regression/browser/Mongo verification is pending. No new npm dependencies.

## V4 additions

Offline reload displays only a stale-labelled non-personal catalogue saved from a farmer dashboard. Never authenticate, reserve stock, or submit a collection offline; owner-scoped drafts preserve retry IDs and require online confirmation. Voice navigation supports help, home, token, and read-aloud in English, Hindi and Marathi, with manual confirmation for all mutations. Completed collection acknowledgements can be printed/saved as PDF. Retailer and admin dashboards have IST daily/monthly operational reports, current stock snapshots, V4 inventory movement history and CSV exports; retailer arrivals use idempotent request IDs. Added shared dashboard projection, indexed-by-ID auth lookup for Mongo, basic mutation limits, expiry sweep, deployment configuration and health route. See [DEPLOYMENT.md](DEPLOYMENT.md), [RESEARCH-V4.md](RESEARCH-V4.md) and [V4-TEST-RESULTS.txt](V4-TEST-RESULTS.txt). Run `npm run research` to regenerate the 240 policy runs. Eight new V4 module tests and six V3 module tests passed; V2's 17 historical tests were not rerun against V4. Full integrated/browser/Mongo/device/Docker testing pending. No new npm dependencies. Offline stock is not guaranteed, ledger starts in V4, and public deployment remains unverified.
