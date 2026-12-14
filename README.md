# KrishiQueue — V1.0 academic foundation

Stock-aware fertilizer collection, virtual queues, farmer-first mobile UI and reproducible algorithm comparison. **All centres, users, quantities, distances, appointments and service times are fictional. Not connected to government systems. Do not use for real fertilizer transactions or personal data.**

## Quick start (Windows / VS Code)

Install Node.js 22 or newer. Open this project folder in VS Code. In PowerShell:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Open **http://localhost:3000**. Select Farmer, Retailer or Administrator. No password is required for these deliberately public demo roles. Use the sign-out button to switch roles; data remains in the local database. The server binds to localhost by default.

By default, the server persists data in `server/data/demo.json` (single process, local use). No cloud account or database server is required. To use actual MongoDB, create a MongoDB Atlas database or local MongoDB instance and put your connection URI in `MONGODB_URI` in `.env`. Never commit the URI. Mongo mode uses version-checked compare-and-swap on one research state document; it is **not a scalable production data model**. Split inventory, bookings and audit logs into separate collections with transactions before production use. The Mongo adapter needs integration testing against your actual database.

```powershell
npm test
npm run build
npm start
```

If port 3000 is in use, edit PORT in `.env`. If you receive an npm network error, check connectivity and retry on your own machine. Node 22 is used for the built-in test runner and env-file support.

## Try the complete demonstration

1. Select Farmer and Hindi, Marathi or English. Choose Urea and 5 bags, compare centres and select Centre B (fictional 5 km away).
2. Review the sample collection window and confirm. A server-created token appears, with queue position and estimated wait. Reload: the saved booking persists. Cancel it to release reserved stock.
3. Make another Centre B reservation, sign out, choose Retailer. See the same token and reserved inventory. Complete the seeded queue entries, start service on the first booking, then complete collection. Physical stock decreases only on completion.
4. Switch to Administrator. Review centre data and audit events. Run the research comparison with 100 requests and seed 42. Compare nearest, shortest queue, highest stock and combined ranking; export CSV.
5. Turn network offline while the page is open. A booking attempt is retained as a pending local draft, not a confirmed token. Reconnect, review and retry the same request. Do not discard an uncertain request without checking booking history.
6. Try voice search in a browser supporting SpeechRecognition, e.g. Chrome on a compatible device. Say “मुझे यूरिया की पाँच बोरी चाहिए”, “मला युरियाच्या पाच पिशव्या पाहिजेत” or “I need five bags of urea”. Verify interpreted values and confirm manually. Voice access needs microphone permissions; support and language availability vary. Some speech engines send audio to a provider and need internet; the app itself does not record or store audio.

## Implementation map

- `client/src/main.jsx`: React role-specific UI, farmer request and token screens, polling, local draft, retailer inventory and queue, admin research.
- `client/src/styles.css`: responsive green/cream design from the approved concept.
- `client/src/i18n.js`, `voice.js`: farmer translations, speech recognition parser and device read-aloud.
- `server/start.mjs`: Express + Vite middleware for development, static production build.
- `server/api.mjs`: demo session cookies, route-level role checks, request routing.
- `server/domain.mjs`: stock accounting, bookings, cancellation, expiry, token ordering, service transitions, scoring.
- `server/store.mjs`: serialized JSON demo store or MongoDB CAS adapter.
- `server/research.mjs`: deterministic simulation using the same request workload for all four methods.
- `tests/`: dependency-free Node tests, including race conditions and API role checks.

## Current release boundaries

This is a first implementation, not the complete 31-screen plan. Demo sign-in is intentionally not real authentication. Never expose this demo on a public server with personal or production data. No farmer identity/OTP, actual government eligibility checks, QR scanning, payments, SMS, real geolocation, official stock feeds or biometric data. No actual collection appointment enforcement: sample windows and a one-hour demo reservation expiry; queue is FIFO across the sample windows. Initial queue entries and service times are seeded. Polling is every 15 seconds, not Socket.IO. Offline draft support uses localStorage while the page is open; no installable PWA, IndexedDB, full offline refresh, or background sync yet. Admin and retailer UI remain English. Voice command parsing is tested using text, not actual microphone hardware. No real-world impact or research novelty has been established. Simulator stock allocation assumes instant travel-independent reservation; average waiting and distance are computed among fulfilled requests; unallocated requests are counted separately, not actual failed trips. Simulation results are not evidence about real farmers. See ROADMAP.md for next versions.

## GitHub

Create a **new private** repository called `KrishiQueue` on GitHub (https://github.com/new), leave it empty, then run:

```powershell
git init
git add .
git commit -m "Initial KrishiQueue V1 foundation"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/KrishiQueue.git
git push -u origin main
git checkout -b feature/real-authentication
```

Replace `YOUR_USERNAME` with your GitHub username. `.env` and local database data are ignored. Do not add this code to unrelated existing projects. For subsequent features work on branches, test and review before merging.
