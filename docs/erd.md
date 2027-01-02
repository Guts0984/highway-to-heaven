# What we store

The app keeps its data in Postgres, in **tables**. A table is like a sheet in Excel: `booking` has one row for each booking.

## The main tables

Each row leads to the next one:

```text
schedule       NG 101 flies every Monday
   ↓
flight         NG 101 on January 4
   ↓
hold           Anna keeps 2 seats for 15 minutes
   ↓
payment        Anna pays €200
   ↓
booking        code K7XQ2M
   ↓
ticket         one for Anna, one for her father
   ↓
boarding_pass  one for each ticket, after check-in
```

## All tables, by module

**Identity**

- `user`: someone with a login.
- `organization`: an airline, or the airport itself.
- `membership`: which role a user has, and where.
- `refresh_token`: who is logged in.
- `email_token`: links to confirm an email, reset a password or accept an invite.

**Flights**

- `airport`: a city we fly to, with its time zone.
- `aircraft_type`: a kind of plane and its seat map.
- `schedule`: a repeating flight.
- `flight`: one departure, with its times, gate and status.
- `flight_cabin`: how many seats a cabin has, and the base price.

**Booking**

- `cabin_inventory`: how many seats of a cabin are taken.
- `hold`: seats kept for someone who hasn't paid yet.
- `hold_passenger`: who will fly, and their extras.
- `seat_assignment`: who has which seat.
- `booking`: a paid trip.
- `ticket`: one person's part of a booking.
- `waitlist_entry`: a place in the waitlist.
- `exchange_rate`: dollars for €1, one row per day.

**Payments**

- `payment`: one try to pay.
- `refund`: money going back.
- `ledger_entry`: every money movement. Rows are only added, never changed.
- `idempotency_key`: remembers each click on "Pay", so a double click charges once.
- `stub_charge`, `stub_refund`: the memory of our pretend payment provider.

**Check-in**

- `boarding_pass`: the pass and its PDF.
- `scan`: every scan at the gate, good or bad.

**Support chat**

- `conversation`: one chat.
- `message`: one message in it.

**Notifications**

- `email_log`: emails already sent, so nobody gets one twice.

**Used by every module**

- `job`: work for the worker, waiting or done.
- `audit_log`: what staff changed, and when.

## What the database itself refuses

Even if our code has a bug, Postgres won't allow:

- selling more seats than a cabin has
- giving one seat to two people
- two active holds of the same kind by one person on one flight
- two bookings from one hold
- two refunds for one payment

The exact columns are in each [feature plan](plan.md#features). Once the code exists, the code is right and this page only explains it.
