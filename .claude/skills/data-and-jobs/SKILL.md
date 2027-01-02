---
name: data-and-jobs
description: Data rules for this project - Postgres vs Redis, job table, BullMQ jobs, holds, ledger, money, time, caching. Load before touching tables, migrations, transactions, queues, job handlers, caches, prices or dates.
---

# Data and jobs

- **Postgres decides, Redis only speeds up or delivers.** Wiping Redis loses no orders, money or queue positions.
- Save every job to the `job` table in the same transaction as the business change.
- Every job handler must be safe to run twice.
- A hold is expired once `expires_at` has passed, even if its job never ran.
- The ledger is append-only. Fix mistakes with a new row.
- Money is whole cents plus a currency, `EUR` or `USD`, never cents alone. Never add or compare different currencies. Totals are per currency.
- Prices are set in euros. The hold saves the currency and the rate, and everything later uses those, never the newest rate. Requests read the rate from Postgres and never call the ECB; only the worker job does.
- Time is stored in UTC and shown in the airport's local time.
- Never cache seat availability, bookings or money. Cache times are in `docs/decisions.md`.
- Never edit an existing migration. Create a new one. It must also work with the previous version of the code, so a broken deploy can be rolled back.
