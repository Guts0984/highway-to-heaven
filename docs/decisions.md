# Decisions

What the product does and what it's built with. Details of each feature are in its [plan](plan.md#features).

## Product

**Highway to Heaven (HTH)** is a made-up airport. Its website sells tickets for many airlines, shows live flights and helps passengers. Realistic in shape, simple in rules.

### Tier 1: built first

**Flights**

- Airlines create schedules. A nightly job creates the flights 30 days ahead.
- A simulation clock moves flights through their statuses.
- The live board is on the home page, and on a full-screen page for the screens inside the airport.
- The home page board also opens without internet. It shows the last known flights and "Last refreshed: 18:32".

**Seats and price**

- Two cabins: Economy and Business. Three fares: Basic, Standard and Flex.
- No overbooking.
- Price = base price × how full the plane is × days until departure × fare.

**Booking and payment**

- 1–9 adults, one way, login required.
- Seats are held for 15 minutes.
- Payment is our own stub, no real money.

**Cancelling**

- Up to 24 hours before departure, whole booking only.
- Basic gets nothing back, Standard gets everything minus €50 (or the same in dollars), Flex gets everything.
- If the airline cancels, everyone gets a full refund. No rebooking.

**Waitlist**, when there are too few seats for the group

- First come, first served. An offer lasts 2 hours.
- Closes 6 hours before departure.

**Check-in**

- From 24 hours to 1 hour before departure.
- The boarding pass is a PDF with a signed QR code.

**Support chat**

- AI answers first and only reads data. A human takes over when needed.

**Languages, money and time**

- English and Ukrainian. The staff area is only in English.
- The passenger pays in euros or dollars. Euros are the default.
- Airlines set prices in euros. Dollars are calculated with the real rate of the European Central Bank, which is free and changes once every working day.
- The currency and the rate are locked when the seats are held. Refunds use the same ones.
- Amounts are stored in whole cents, always with their currency.
- Time is stored in UTC and shown in the airport's local time. HTH uses `Europe/Kyiv`.

### Tier 2: built after everything above

**Virtual queue**, for sale events only

- People who come early are shuffled. Later ones wait in order.
- 50 people are let in every 10 seconds. Each has 10 minutes to start booking.
- One place per user. The position is shown live.
- When the flight sells out, the rest are offered the waitlist.

**Payouts** to airlines

- Sent weekly, after departure. The airport keeps 10%. Euros and dollars are paid out separately.
- After 3 failed tries, Finance retries by hand.
- For testing, an IBAN ending in `0000` always fails.

**Lounges**, 2 of them

- Free for Business. Others pay €35 per visit, or €99 a year for 6 visits.
- Entry is by signed QR code. The passenger must be checked in and depart within 3 hours, and the lounge can't be full.
- A visitor counts as gone at departure or after 3 hours.

**Parking**

- P1 costs €25 a day, P3 costs €8 a day.
- Places are limited. Drivers give a licence plate and get a QR code.

**Technical extras**

- GraphQL, only for reading back-office data.
- Grafana.
- Real emails through a free provider.

### Tier 3: probably never built

- **Fast track:** 30-minute slots, €10.
- **SkyPass:** an outside lounge program that pays us per visit.

### Not building

Round trips, children, changing flights, 3-D Secure, passport data, baggage tracking, shops, two-factor login, full request tracing.

## Emails

What we send, by area:

- **Account:** Verify email, reset password, staff invite
- **Booking:** Ticket with PDF, booking cancelled, refund completed
- **Flight:** Delay over 30 minutes, gate change (after check-in only), flight cancelled
- **Check-in:** Check-in is open, boarding pass
- **Waitlist:** Seat offer, offer expired
- **Support:** An agent replied while you were away
- **Tier 2:** Lounge and parking confirmations

Staff see everything else in their dashboard.

## People

What each role can see:

- **Guest:** Flights and the board
- **Passenger:** Own bookings
- **Airline staff, gate agent:** Own airline only
- **Ops admin:** Flights, airlines, users
- **Support agent:** Chats and the bookings of those passengers
- **Finance, lounge desk:** Tier 2

One person can have several roles. Staff join by email invite only.

## Technology

- **Monorepo:** pnpm workspaces + Turborepo, TypeScript 6
- **Backend:** NestJS 12, two api copies and one worker. Hexagonal folders only in modules with real rules, the others stay [simple](architecture.md#inside-a-module)
- **Modules:** Booking owns seat counts and the waitlist, Flights only plans and runs flights. See [Architecture](architecture.md#the-parts-of-the-business)
- **Frontend:** Next.js 16, Feature-Sliced Design, TanStack Query, React Hook Form, Tailwind, next-intl
- **API:** REST, client generated from OpenAPI
- **Errors and logs:** Errors use Problem Details, a standard JSON format. Logs come from Nest's own logger: JSON on the server, readable text on your computer. Each request gets a trace ID from us, which the visitor sees in `X-Trace-Id`
- **Data:** Postgres with Drizzle decides. Redis runs jobs, cache and live messages
- **Jobs:** BullMQ, one queue for all jobs, 5 tries each. Redis gets only a job's ID, never its data, so Bull Board can't show email addresses or login links
- **Files, email:** MinIO, Mailpit. MinIO no longer publishes its own free images, so we use the build from Chainguard, on one exact version, and it can't be reached from the internet
- **AI:** Gemini free tier, then Ollama (local only), then a human
- **Login:** Built by us for practice, not a ready library. 15-minute access token, refresh token stored hashed in Postgres
- **Login safety:** Requests from other websites are refused. Demo accounts can't invite staff, change roles, change their login or open Bull Board. Details in [F1](plans/01-setup-and-login.md#6-login)
- **Tests:** Vitest, real Postgres and Redis, Playwright
- **Hosting:** Own server with Coolify, `hth.portfoliostore.net`, GitHub Actions. A deploy may take our site offline for a short time, but never the other sites on the server. It has 1 CPU core and 4 GB of memory, so all our containers together may use at most about 1.3 GB. Every image is tagged with its commit, and Coolify deploys the images of the commit it is on. The steps are in [Deploy](deploy.md)
- **Database copies:** one a day, the last 7 are kept, on the same server
- **Load tests:** k6, free and in Docker. Only on the owner's computer, never on the server. Built last, in [F9](plans/09-load-practice.md)

**Versions:** pinned to a major (`^16.0.0`), exact ones come from the lockfile. Drizzle is still 0.x, so it is pinned to a minor (`~0.45.0`).

## Limits

How often someone may do something before we refuse:

- **Any request (nginx):** 20 per second per IP, bursts of up to 60 more
- **Login:** 5 failed per 15 minutes per email + IP. A login that works starts the count again
- **Sign-up:** 5 per hour per IP
- **Password reset:** 3 per hour per email
- **Search:** 60 per minute per IP
- **Hold:** 10 per minute per user
- **Pay:** 5 per minute per user
- **AI message:** 20 per hour per user

If Redis is down, requests are let through; the nginx limit still works.

## Cache

How long we keep a copy before asking Postgres again:

- **Airports, airlines, seat maps:** 24 hours
- **Flight details:** 60 seconds
- **Search:** 30 seconds
- **Flight board:** 10 seconds

Cleared early when the data changes, except search. Never cached: free seats, bookings, money.

## Waiting for the owner

These are proposals. The plans assume them, but nobody has approved them yet. Each question is followed by our proposal.

- **When do ticket sales stop?** 2 hours before departure
- **The hold runs out while the card is being charged:** Automatic refund
- **A flight is delayed:** Check-in and cancellation times move with it. No cancelling after check-in
- **Exact price factors and extras:** The numbers in [F3](plans/03-search-and-hold.md)
- **Is the €50 fee per booking or per passenger?** Per booking
- **How do we design the pages?** About 7 main passenger pages in Figma on the free plan: its AI draws one part at a time, the owner finishes it by hand. Claude builds the other pages and all staff pages straight in code. Everything uses shadcn/ui. The plan is [F10](plans/10-design.md)
