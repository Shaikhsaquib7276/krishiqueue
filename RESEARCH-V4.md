# V4 reproducible experiment report (synthetic)

## Research question and evaluation

Does stock-backed booking plus a travel/wait/stock-pressure ranking reduce failed visits and waiting while limiting extra travel under varied demand? Compare six policies under four scenarios, using the identical seeded workload per scenario, size and seed. See `RESEARCH-V3.md` for the mathematical model and caveats. Run `npm run research` (or `node scripts/research-v4.mjs` without installed npm dependencies). Outputs: `research/v4-runs.csv` and `research/v4-summary.csv`.

Actual execution in Node 22: 4 scenarios × 2 request counts (200 and 1000) × 5 seeds (42–46) × 6 policies = 240 policy runs. 48 group summary rows. Averages are means across five independent simulated workloads, not real observations; each workload is paired across policies. Wait is on-site waiting among served arrivals; distance is one-way among arrivals including failed trips; unallocated requests do not count as visits. Fulfilment and equity include no-shows in the original request denominator. P95 summary is mean of run-specific P95s, not pooled P95. No inferential claims or statistical significance tests are reported.

## Example: 1,000-request peak scenario (mean across seeds 42–46)

| Policy | Fulfilled | Failed visits | Mean wait (min) | Mean travel (km) |
|---|---:|---:|---:|---:|
| Walk-in nearest | 674.8 | 232.0 | 493.102 | 5.684 |
| Reservation nearest | 906.8 | 0.0 | 445.130 | 6.588 |
| Reservation shortest queue | 906.8 | 0.0 | 347.360 | 7.710 |
| Reservation highest stock | 906.8 | 0.0 | 381.282 | 7.714 |
| Reservation fixed weighted | 906.8 | 0.0 | 377.670 | 6.538 |
| Reservation adaptive | 906.8 | 0.0 | 347.972 | 6.568 |

In this synthetic peak workload, all reservation policies eliminate modeled failed visits because stock is held before travel. This is a property of the model, not proof that real stores will eliminate failed visits. Adaptive mean wait is around 21.8% lower than reservation-nearest, with similar one-way distance. Shortest-queue mean wait is marginally lower than adaptive, with about 1.14 km more travel per arrival. The very high waits under peak load are a deliberate simulated capacity stress case and should not be represented as observed farmer waiting times. Stock shortages still produce unallocated requests; the algorithm cannot manufacture stock. In the 200-request shortage case, adaptive fulfilment averages 112.2 of 200 while highest-stock averages 113.6, demonstrating that adaptive does not win all metrics.

## V4 operational contributions

A role-scoped inventory movement ledger, idempotent delivery receipts, collection acknowledgement print view, daily/monthly reports with IST dates and cohort outcomes, anonymous cached stock catalogue after offline reload, safe owner-scoped drafts, three-language voice navigation and shared queue projection. These are engineering improvements distinct from research novelty. Report summaries use booking creation day for cohort counts and completion day for collection quantities; inventory snapshots are current. Ledger history starts with V4 movements, not historical invented data.

## Limitations and next research steps

No actual government stock feeds, farm demand records, store travel routes, official eligibility, real appointment constraints in the simulator or validated novelty claim. No field study yet. Study 5–8 peer-reviewed papers on inventory-constrained scheduling, queueing and allocation; define the exact literature gap; run additional sensitivity analysis on weights, service time, travel speed and stock ratios; collect permission-based anonymous observations and compare voice/manual task time/error rates. Do not use these synthetic numbers as real-world farmer survey results. Prepare the IEEE-format manuscript only after literature review and experimental interpretation; publication is not guaranteed.
