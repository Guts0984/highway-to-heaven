# Plan

The one place to see what we build, in which order, and where we are now.

## The app

Highway to Heaven (HTH) is a made-up airport. Its website sells tickets for many airlines, shows live flights and helps passengers.

| Part         | What it does                                  |
| ------------ | --------------------------------------------- |
| **Web**      | The pages, for passengers and staff. Next.js  |
| **API**      | Checks every rule. NestJS, runs as two copies |
| **Postgres** | Keeps all the data and has the final word     |
| **Redis**    | Jobs, cache and live updates                  |
| **Worker**   | PDFs, emails and timers                       |

| Question                     | Read             |
| ---------------------------- | ---------------- |
| What did we decide?          | [Decisions]      |
| What happens in the airport? | [Event storming] |
| What does each word mean?    | [Language]       |
| How is the code split up?    | [Architecture]   |
| What do we store?            | [Tables]         |
| How does it get online?      | [Deploy]         |

## Where we are now

[F1], setup and login, is being built. F1.1 to F1.4 are done: `docker compose up` starts an almost empty site at `http://localhost:8080`, and every push to `main` goes online at `https://hth.portfoliostore.net`. The api has one error format, logs with trace IDs, a health check and rate limits. The worker sends emails through the `job` table, so no job is lost when Redis is. No page or endpoint uses the emails, limits or audit log yet: login in F1.6 is the first. The commands are in the [README](../README.md).

**Next step:** F1.5, the owner's first task: the `Money` class.

**Later:** [F10], the design in Figma. The owner answers its open questions and approves it when we get there, before F1.7.

"F1.1" means feature 1, step 1. The steps are listed in each feature's plan.

## Features

| Plan | Feature               | Needs      | Status      |
| ---- | --------------------- | ---------- | ----------- |
| [F1] | Setup and login       | none       | In progress |
| [F10] | Design              | none       | To approve  |
| [F2] | Flights and board     | F1         | To approve  |
| [F3] | Search and hold       | F2         | To approve  |
| [F4] | Payment and ticket    | F3         | To approve  |
| [F5] | Cancel and refund     | F4         | To approve  |
| [F6] | Check-in and boarding | F4         | To approve  |
| [F7] | Waitlist              | F3, F4, F5 | To approve  |
| [F8] | Support chat          | F1, F4     | To approve  |
| [F9] | Load practice         | F1, F3     | To approve  |

The table is in building order. F10 was added later, so its number is high, but it is built during F1, before the first page.

Status goes: To approve → Approved → In progress → Done.

### What each one gives

- **F1:** Docker, deploy, jobs, emails, accounts and roles.
- **F10:** The look of the site, made in Figma and built with shadcn/ui. Goes alongside F1, before its first page (F1.7).
- **F2:** Schedules, flights, simulation clock, live board that also opens without internet.
- **F3:** Search, prices, seat map, 15-minute hold.
- **F4:** Payment, booking, PDF ticket by email.
- **F5:** Refunds, airline cancellations, deleting an account.
- **F6:** Seats, QR boarding pass, gate scanner.
- **F7:** Freed seats go to the next person in line.
- **F8:** AI answers, a human takes over.
- **F9:** Load tests, finding bottlenecks, one api copy against two.

**Tier 2** starts when F1 to F10 are done, and gets its plans then: virtual queue, payouts and finance, lounges, parking, GraphQL, Grafana, real emails.

## Working in steps

Each plan has a list of steps, for example F4.1 to F4.9. One session does one step.

```text
You write: continue F4
        ↓
Claude reads the plan and does the next open step
        ↓
Tests pass, and the step is marked as Done
        ↓
You commit and clear the session
        ↓
Again, until the feature is done
```

| You write       | Claude does                         |
| --------------- | ----------------------------------- |
| `continue F4`   | The next open step of F4            |
| `continue F4.6` | That step, if earlier ones are done |
| `continue`      | The step under "Where we are now"      |

- **Claude's step:** builds it with tests, then marks it done.
- **Owner's step:** Claude explains the task and writes failing tests. You write the code, Claude reviews it. It is done when the tests pass and the review is fixed.
- **A step stopped halfway:** its mark says `Started`, and a note under the table says what is left.

[Decisions]: decisions.md
[Event storming]: event-storming.md
[Language]: ubiquitous-language.md
[Architecture]: architecture.md
[Tables]: erd.md
[Deploy]: deploy.md
[F1]: plans/01-setup-and-login.md
[F2]: plans/02-flights-and-board.md
[F3]: plans/03-search-and-hold.md
[F4]: plans/04-payment-and-ticket.md
[F5]: plans/05-cancel-and-refund.md
[F6]: plans/06-check-in-and-boarding.md
[F7]: plans/07-waitlist.md
[F8]: plans/08-support-chat.md
[F9]: plans/09-load-practice.md
[F10]: plans/10-design.md
