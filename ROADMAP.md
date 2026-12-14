# Implementation and research roadmap

## V1 foundation (current)
- Farmer, retailer and admin sample accounts and screens.
- Product and quantity selection, fictional centres and weighted recommendations.
- Stock-backed reservation, request idempotency, cancellation, expiry, basic queue and retailer stock updates.
- Basic voice support, farmer UI in Hindi/Marathi/English, local draft retry.
- Reproducible simulated comparative algorithms, CSV export, audit events.
- JSON persistence for local development, optional MongoDB adapter.

## V1.1 — Real application basics
- Replace demo role switching with separate authenticated accounts, password hashing, role and centre ownership checks, CSRF protection, rate limits, server-side session store and HTTPS. Farmer registration must avoid unnecessary identity details.
- Normalize MongoDB schemas into users, centres, products, inventories, bookings, service sessions and append-only audit records. Add unique request ID indexes, transaction tests, and backups.
- Implement dated appointments, capacity limits per window, time-zone handling, collection expiry and partial fulfilment. Record actual service duration and validate stock adjustments.
- Add actual village and centre location data only with permission. Retailer-assisted bookings with informed consent.

## V2 — Farmer experience
- Expand multilingual coverage to retailer and admin, better voice grammar and user-tested read-aloud cues; manual controls always available.
- QR tokens and scan/verification, Socket.IO status notifications with polling fallback.
- Offline PWA using service worker, IndexedDB outbox, safe retries, visible stale timestamps. Offline request remains provisional until server confirms.
- Low-data mode, accessible focus order, contrast, screen reader and mobile usability tests.

## V3 — Research
- Literature review (5–8 papers), government-system and competitor analysis to verify research gap. Do not claim existing booking/queue functionality is novel.
- Obtain ethical consent for field survey / operational observations. Use anonymous or synthetic data until authorized.
- Define hard eligibility rules, actual distance and travel time, stock, dated service capacity and fairness rules. Dynamic waiting-time estimator from service history. Compare greedy baselines with capacity-aware allocation. Evaluate with repeated random seeds and real observations separately. Report allocation rate, distance and waiting time, stock utilization, fairness and algorithm latency, including negative results and limitations.
- Implement proper experimental design, graphs, black book and IEEE-format paper. Separate primary allocation research from secondary voice usability experiments.

## V4 — Optional
- SMS gateway only if actual two-way support, costs and regulations are verified; assisted access remains the default.
- Concurrent load testing, monitoring, operational recovery, security audit, authorization checks and deployment. No government integration without authorization.
