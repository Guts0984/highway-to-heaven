---
name: backend
description: Backend rules for this project - module folders, hexagonal layers, ports, errors, REST. Load before writing, planning or reviewing code in apps/api, apps/worker or packages/backend-core.
---

# Backend

- Choose a module's structure by how complex its rules are, never by habit:
  - **Full** (Booking, Payments): `domain/`, `application/`, `infrastructure/`, `presentation/`. `domain/` imports no framework, database or queue code.
  - **Simple with rules** (Flights, Check-in, Support chat): controller, service, repository, plus `*.rules.ts` with plain functions or a small class that import no framework, database or queue code.
  - **Simple** (Identity, Notifications): controller, service, repository.
- A new module starts simple. Move it to full when its rules outgrow one small `*.rules.ts` file. Details: `docs/architecture.md`.
- A module never reads another module's tables. It calls that module's public interface or reacts to its events.
- Booking owns seat counts, seat assignments and the waitlist. Flights owns schedules, times, gates and statuses.
- In every module, outside systems sit behind a port: payments, payouts, email, AI, file storage, exchange rates.
- Business rules in any module throw `DomainError(code, details)`. One global filter turns it into Problem Details JSON.
- REST for everything. GraphQL is tier 2 and only reads back-office data.

Also load `data-and-jobs` when the code touches the database, Redis, money, time or a job, and `api-security` when it adds or changes an endpoint.
