# V4 deployment and validation

**Academic pilot, not a public production service.** No real farmer data, subsidy or official fertilizer integration until approvals, live verification and security review are complete. SMS/OTP remains an external integration, not simulated as working.

## Local Windows CMD

Node 22+; use the repository root:

```cmd
npm install
copy .env.example .env
npm run dev
```

Open http://localhost:3000. Demo mode is local only. If dependencies fail with ECONNRESET, that network issue must be resolved on a permitted connection; no dependency changes were needed for V4.

## Production-style test (local)

```cmd
npm test
npm run build
npm start
```

Open once while online, allow the service worker to install, then reload offline to view the last saved **non-personal** centre catalogue. No offline authentication, stock reservation or collection is permitted. Reconnect and sign in to recover account-scoped drafts. Existing drafts may contain request details but not passwords; use a trusted device. Clear site data to remove local records only after checking uncertain requests with the server.

## Hosted pilot configuration (not deployed)

A Dockerfile and .dockerignore are provided. Build image with `docker build -t krishiqueue:v4 .`. Use a host that supports containers, persistent MongoDB Atlas/replica-set storage and a trusted HTTPS reverse proxy. Example platform settings: Docker runtime, health path `/healthz`, externally visible hostname in `PUBLIC_HOST` (hostname plus port if nonstandard, no scheme), `HOST=0.0.0.0`, `PORT` supplied by platform, `DEMO_MODE=false`, `COOKIE_SECURE=true`, `MONGODB_URI` (secret), `ADMIN_MOBILE` and strong `ADMIN_PASSWORD` (secret, first startup). Never commit credentials. Set access controls at the reverse proxy for a private academic demonstration; do not expose the site publicly merely because it builds. The server rejects public binding without account mode, secure cookie flag, public host and Mongo connection string. HTTPS termination must be enforced externally. The runtime image does not include the source test suite or build tools outside installed dependencies. The health endpoint indicates process liveness, not verified DB health. Docker image/build and hosted configuration are untested in this environment.

## Validation before production use

1. Run all regression tests and actual browser build; verify farmer/retailer/admin flows on phone and desktop, speech languages, manual QR fallback and print receipt.
2. Test MongoDB transactions with simultaneous arrivals, booking requests, expiry and cancellation on a replica set. This academic adapter still uses a global revision lock and reads collections into memory. Real scalability requires targeted queries/indexes, migrations, and load testing.
3. Test offline cold reload, storage-denied browser, network loss mid-booking and mid-stock-arrival, duplicate retries, account switching, stale stock warnings and online recovery. Never claim cached stock is confirmed.
4. Conduct security review, threat modelling, privacy review, backups/restore and monitoring; add verified identity, phone OTP/password recovery via an authorized provider, institutional eligibility rules, and transport/data retention policies. Rate limiting is basic in-process protection, not abuse-proof across replicas.
5. Run consenting farmer usability tests; validate algorithm assumptions against actual service observations and literature. Synthetic experiments are not field measurements.
