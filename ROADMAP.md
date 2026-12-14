# KrishiQueue roadmap — V2 integrated prototype

Implemented in source: multilingual farmer UI and voice search/read-aloud; account/demo modes; centre and retailer management; inventory and stock-backed reservation; dated capacity-limited windows; QR token and manual/camera verification; queue lifecycle and SSE invalidation; assisted booking; complaints; profile; optional browser GPS distance; offline static shell and pending drafts; reproducible research lab; local JSON and Mongo collection adapter.

Required verification: install npm dependencies, run browser and mobile workflows, test MongoDB transactions on replica set, run QR and speech device tests, test service worker and SSE over HTTPS, load testing and security review.

Remaining extensions: SMS/OTP provider, official fertilizer eligibility and inventory integration (requires authorization), real map route distances, multilingual retailer/admin translations, full offline account-safe browsing/background sync, password recovery, scheduled stock audit and backup, granular reports/analytics, separate high-scale data access, full 31 distinct screens if required, field usability study and literature review.

No real-world performance or novelty claim until validated.

## V3 research-enhanced pilot

Added shared adaptive ranking, historical service ETA, advisory slot availability, farmer stock watch, aggregate demand and scenario-based multi-seed research lab. Six new module tests passed. Next: install/build verification, integrated regression tests, real device trials, Mongo/load/security review, verified OTP/SMS integration only with authorized providers, field study and research gap validation.

## V4 research and operations pilot

Added offline read-only catalogue after reload; durable, account-scoped request IDs; voice navigation; printable acknowledgements; stock arrivals, adjustments and distribution ledger; retailer daily/monthly and admin aggregate reports/CSV; shared queue projection and auth read optimization; basic mutation rate limit and expiry sweep; Docker and deployment guide; reproducible research CSVs and analysis. No new dependencies. Remaining: full regression/build and browser/device/Mongo/Docker validation, real identity/OTP/SMS integration, institutional approval, full security/load testing and field research. No production or novelty claim.
