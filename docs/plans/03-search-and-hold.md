# F3. Search and hold

A passenger finds a flight, chooses seats and has 15 minutes to pay. This is the heart of the app.

**Starts with:** flights and cabins (F2).
**Not included:** payment (F4), waitlist (F7).

## 1. What must always be true

1. A seat belongs to at most one person.
2. A cabin never has more seats taken than it has.
3. The price doesn't change once the seats are held.
4. Unpaid seats go back on sale by themselves.

## 2. The normal path

```text
Search
        ↓
Choose a flight and a fare
        ↓
Choose seats and extras
        ↓
Seats are held, 15 minutes start
        ↓
Fill in passenger names
        ↓
Pay (F4)
```

## 3. Holding seats

Everything happens in one database transaction:

1. Check that sales are open and the price is still the one the passenger saw.
2. Add the seats to `taken`, but only if they fit under `capacity`. Otherwise: `CABIN_SOLD_OUT`.
3. Save each chosen seat. The database allows each seat once per flight. Otherwise: `SEAT_ALREADY_HELD`.
4. Save the hold with `expires_at` and an outbox row for the timer.

All these tables belong to Booking. It asks Flights only for the flight's status and times, through its public interface.

If any step fails, all of it is undone. Two people clicking the same seat both reach step 3, and the database lets only one through.

**Without a chosen seat** a passenger still counts in `taken`. The seat number comes at check-in.

## 4. Life of a hold

```text
A new hold is Active. From there:

Active  →  Paid       payment succeeded
Active  →  Expired    15 minutes passed
Active  →  Released   the passenger gave up
```

A timer job releases the seats after 15 minutes. If it gets lost, a check every minute finds the hold.
A hold can't be paid after `expires_at`, even if its seats haven't been released yet.

## 5. Price

`base price × fullness × days left × fare`, rounded to a whole cent. All numbers are in config.

**How full the cabin is**

- Under 50%: × 1.0
- 50–80%: × 1.25
- Over 80%: × 1.6

**Days left**

- Over 14: × 1.0
- 7–14: × 1.2
- Under 7: × 1.5

**Fare**

- Basic: × 1.0
- Standard: × 1.3
- Flex: × 1.7

**Extras, per passenger**

- **Choosing a seat:** €10 on Basic, free on Standard and Flex
- **Checked bag:** €30
- **Priority boarding:** €15

One hold has one cabin, one fare and one currency for everybody in it.
Bags and priority boarding are chosen together with the seats, before the hold, so the price is final once the seats are held. Names come after.

**Euros or dollars.** All prices above are in euros. The passenger can switch to dollars at the top of any page, and the browser remembers it.

- Dollars = euros × the newest saved rate of the European Central Bank (ECB).
- Each price and extra is converted and rounded to a whole cent first, then added up. So the total always matches the lines above it.
- The hold saves the currency and the rate. Switching the currency or a new rate doesn't affect it.
- If a new rate arrives between the search and the hold, the passenger sees the usual "The price is now..." message.

**Where the rate comes from.** The ECB publishes one rate each working day, in the afternoon, in a free public file. A worker job checks it every hour and saves a new rate in Postgres. Passengers never wait for the ECB, because prices use the saved rate.

- **Weekend, holiday, or the ECB is down:** We keep using the last saved rate
- **The answer is broken, or differs from the last rate by over 10%:** We don't save it and log an error
- **Nothing is saved yet, such as on a new computer or in tests:** The starting rate from config, 1.10

The ECB sits behind `ExchangeRatePort`, so tests use a fake and never go online.

## 6. What can go wrong

- **Someone else took the seat:** "Seat 12A was just taken". The map reloads, other choices stay.
- **Fewer seats left than needed:** "Only 2 seats left"
- **Price changed since the search:** "The price is now €135, it was €120. Continue?"
- **Second hold on the same flight:** They return to the hold they already have
- **Page closed and reopened:** The hold and the remaining time are still there
- **Timer runs out:** "Your seats were released", with a link to search
- **Email not verified:** "Please confirm your email first"

## 7. Endpoints

- `GET /flights/search`: From, to, date, passengers, currency. Part of Booking: Flights gives the flights, Booking adds free seats and prices. Cached for 30 seconds in euros, converted afterwards.
- `GET /flights/{id}/fares`: Prices of each cabin and fare, in the chosen currency
- `GET /flights/{id}/seats`: Seat map. Never cached.
- `POST /holds`: Holds seats with their extras, in the chosen currency. If there is already an active hold on this flight, returns that one.
- `GET /holds/{id}`: Hold with its remaining time
- `PUT /holds/{id}/passengers`: Names and birth dates
- `DELETE /holds/{id}`: Gives the seats back

**Errors**

- `403`: `EMAIL_NOT_VERIFIED`
- `404`: `HOLD_NOT_FOUND`, also for someone else's hold
- `409`: `SEAT_ALREADY_HELD`, `CABIN_SOLD_OUT`, `PRICE_CHANGED`, `SALES_CLOSED`, `HOLD_EXPIRED`

## 8. Tables

- `cabin_inventory`: `flight_id` + cabin unique, `capacity`, `taken`, base price. The database checks `taken` ≤ `capacity`.
- `hold`: `user_id`, `flight_id`, cabin, fare, `price_cents`, `currency`, `usd_rate`, `status`, `expires_at`
- `hold_passenger`: Extras, saved with the hold. Name and birth date, filled in later.
- `seat_assignment`: `flight_id` + `seat_number` unique, deleted on release
- `exchange_rate`: `rate_date` unique, `usd_rate`. Rows are only added. The newest one is used.

A partial unique index allows one active hold per user and flight. So a double click can't hold seats twice, and no `Idempotency-Key` is needed here.

**Where `cabin_inventory` comes from:** Booking creates the rows when it gets `flight.generated`, copying capacity and base price from Flights. These never change for a flight, so the copy can't get old. Step F3.1 also creates the rows for flights that already exist.

## 9. Pages

- **Search:** Form and results with "from €120" or "from $132"
- **Flight:** Fares side by side with their rules
- **Seats:** Map, chosen seats, bag and priority boarding for each passenger, total
- **Passengers:** A form for each person, countdown on top

The seat map reloads every 15 seconds and after a conflict.

## 10. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F3.1** Claude: tables, search, prices, exchange rate job
- **F3.2** **Owner, task A:** `Hold` class
- **F3.3** Claude: releasing a hold: use case, port and adapter, as the example
- **F3.4** **Owner, task B:** holding seats
- **F3.5** Claude: timer job, check every minute, endpoints
- **F3.6** Claude: search, flight and passenger pages
- **F3.7** **Owner, task C:** seat map with countdown
- **F3.8** Both: e2e test, review, deploy

### Task A: `Hold` class (backend, DDD)

`isExpired(now)`, `markPaid(now)`, `expire(now)`, `release()`. Each one throws if the current state doesn't allow it.

**You learn:** an object with a life cycle. Time comes in as a parameter, so tests don't have to wait 15 minutes.

### Task B: holding seats (backend, hexagonal)

Booking is the first module with four folders. F3.3 is your finished example.

Write the `HoldSeats` use case, and the adapter that saves a hold with Drizzle. The port between them is given.

**You learn:** why the use case doesn't know that Postgres exists, and how the database settles a race.

### Task C: seat map (frontend)

Draw the cabin from data. Seats are free, taken or chosen. Limit the choice to the number of passengers. Show the countdown, which uses the server's end time and not a local 15 minutes. It must work with a keyboard.

**You learn:** state in React, and building a component from data.

## 11. Tests

**Unit**

- `Hold` rules, price factors and their limits, converting to dollars and rounding

**Integration**

- 50 people hold the same seat at once: 1 succeeds
- The same person sends 10 holds at once: 1 hold, returned 10 times
- 50 people want the last 3 seats: 3 are sold, `taken` is correct
- Hold for 3 seats where 1 is taken: nothing is saved
- The timer job is lost: the seats are free within about a minute
- `flight.generated` arrives twice: one inventory row per cabin
- A new rate arrives after the hold: the hold's price stays the same
- The ECB is down or sends nonsense: the last good rate is used
- The rate job runs twice: one row per day
- The release runs twice: the seats are given back once

**e2e**

- Two browsers choose the same seat. One continues, the other sees the message.

## 12. Done when

- [ ] Two people click the same seat at once and exactly one gets it
- [ ] Closing the browser and coming back keeps the hold
- [ ] An abandoned hold frees its seats without anyone doing anything
