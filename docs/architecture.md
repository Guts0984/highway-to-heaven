# Architecture

## The parts of the business

A real airport has departments: one sells tickets, another checks people in. Our code is split the same way. Each department is a folder of backend code called a **module**.

This is one ticket's way through the app. On the right is the module that does the work:

```text
Airline adds a flight       →  Flights
        ↓
Passenger logs in           →  Identity
        ↓
Passenger holds seats       →  Booking
        ↓
Passenger pays              →  Payments
        ↓
Ticket comes by email       →  Notifications
        ↓
Passenger checks in         →  Check-in

At any time:

Looks at the flight board   →  Flights
Asks a question             →  Support chat
```

These seven modules are built first. Later, in tier 2, come four more: **Lounges**, **Parking**, **Virtual queue** (for big ticket sales) and **Payouts** (paying the airlines).

Two rules keep the modules apart:

- **Each module has its own tables, and no other module may read them.** If Check-in needs a ticket, it asks Booking.
- **Booking owns the seats and the waitlist.** Flights knows which flights exist, their times, gates and statuses, and how big they are.

Passengers and staff use the same website. The staff pages are under `/staff`, and each role sees only its own part.

In the DDD book's words, Booking is **core**, Flights and Check-in are **supporting**, and the rest are **generic**.

## What runs

Example: a visitor buys a ticket.

```text
Visitor opens the site      →  nginx sends them to web or api
        ↓
Visitor pays                →  api saves the booking in Postgres
        ↓
PDF and email are slow      →  api leaves that work in Redis
        ↓
A moment later              →  worker picks it up
                                 ├─ saves the PDF in MinIO
                                 └─ sends the email to Mailpit
```

- **nginx** is the front door. It sends each visitor to the right program.
- **api** runs as two copies, so one can fail. Live updates go through Redis, so they reach visitors on both copies.
- **worker** also does everything on a timer: ends holds after 15 minutes, creates new flights every night and moves flights through the day.
- **Postgres** keeps everything important. **Redis** can be wiped without losing anything.
- **MinIO** stores files. **Mailpit** catches emails, so no real ones are sent.

The worker also uses two services outside our server. Both may fail without breaking the app:

- **European Central Bank:** the dollar rate. If it is down, we use the last one.
- **Gemini:** AI answers in the chat. If it is down, a human answers.

## Inside a module

The harder the rules, the more structure a module gets:

- **Four folders:** Booking, Payments.
- **Controller, service, repository and a small `*.rules.ts` file:** Flights, Check-in, Support chat.
- **Controller, service, repository:** Identity, Notifications.

A new module starts simple and gets four folders when its rules outgrow one small file.

The four folders, when a passenger holds seat 12A:

```text
Passenger holds seat 12A
        ↓
presentation                   receives the request
        ↓
application                    runs the steps
        ├─→ domain             checks the rules
        └─→ infrastructure     saves to Postgres
```

`domain` knows nothing about the other three, so the rules can be tested without a database.

Between `application` and the outside world there is a **port**: an interface such as "something that can save a hold". The code that really does it is an **adapter**. Every module uses ports for outside systems such as email and AI, so tests can use a fake.

## How a job survives a Redis crash

```text
api saves the booking and a note "send email" in Postgres
        ↓
worker turns the note into a job in Redis ←───┐
        ↓                                     │
was the email sent within 5 minutes?  ── no ──┘
        ↓ yes
the note is marked as done
```

The note stays in Postgres until the email is sent, so a lost job is simply sent again. That's why every job must be safe to run twice.
