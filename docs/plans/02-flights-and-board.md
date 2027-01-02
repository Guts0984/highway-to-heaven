# F2. Flights and board

Airlines plan flights, a simulation makes them happen, and everyone watches the board.

**Starts with:** login and roles (F1).
**Not included:** search, prices, booking.

## 1. What must always be true

1. A schedule creates at most one flight per day.
2. A flight's status only moves along the allowed arrows.
3. The simulation never overrides what a person decided.
4. Airline staff see and change only their own flights.

## 2. How flights appear

```text
Airline staff make a schedule:
NG 101, Monday and Wednesday, 08:15
        ↓
Every night: flights for the next 30 days
        ↓
The simulation clock moves them through the day
        ↓
The live board shows every change

Staff can also change a flight by hand.
```

- A schedule keeps **local** time. The flight stores UTC. So 08:15 stays 08:15 when the clocks change.
- The nightly job can run twice without harm, because `schedule_id` + `date` is unique.
- Each new flight sends the event `flight.generated`. From F3 on, Booking uses it to put the seats on sale.
- Changing a schedule affects only flights created later.

## 3. Flight status

```text
A new flight is Scheduled. From there:

Scheduled    →  Delayed, Boarding or Cancelled
Delayed      →  Scheduled, Boarding or Cancelled
Boarding     →  GateClosed
GateClosed   →  Departed
Departed     →  Landed or Diverted
```

## 4. Simulation clock

A worker job runs every 30 seconds and moves flights by their current departure time.

- **3 hours before:** About 1 flight in 7 gets a delay of 15–120 minutes
- **40 minutes before:** `Boarding`
- **15 minutes before:** `GateClosed`
- **Departure time:** `Departed`
- **Arrival time:** `Landed`, very rarely `Diverted`

When staff change a flight by hand, the clock leaves that flight's **delay** alone from then on.
If the worker was off for an hour, the clock catches up one status at a time, so no event is skipped.

## 5. Demo data

`pnpm seed` always creates the same data, with dates counted from today: 5 made-up airlines, 20 real cities, about 40 flights a day. Later plans add 200 passengers with bookings, a sold-out flight with a waitlist, and an open chat.

- On your computer it runs only when the database is empty.
- The deployed site is reset every night at 04:00.

## 6. What can go wrong

- **Two people change a flight at once:** The second gets "This flight was just changed" and sees the new state
- **Status jump that isn't allowed:** `409 INVALID_STATUS_CHANGE`
- **Two workers run the clock:** Rows are locked, each flight is handled once
- **Browser loses its connection:** The last flights stay on screen with "Last refreshed: 18:32". It reloads the board when it reconnects. See [section 9](#the-board-without-internet)

Cancelling a flight only changes its status here. Refunds come in F5.

## 7. Endpoints

And who may use them:

- `GET /board?direction=departures`: Everyone. Flights from 2 hours ago to 12 hours ahead.
- `GET /flights/{id}`: Everyone
- `GET /airport-info`: Everyone. The support chat uses the same texts (F8).
- `GET`, `POST`, `PATCH /staff/schedules`: Airline staff
- `GET /staff/flights`: Airline staff (own), ops admin (all)
- `PATCH /staff/flights/{id}`: The same people. Changes gate, delay or status.
- `GET`, `POST`, `PATCH /staff/airlines`: Ops admin

**Live:** the event `flight.updated` goes to everyone watching the board, through both api copies.

## 8. Tables

- `airport`: Code, city, time zone
- `aircraft_type`: Seat map: rows, letters, cabins, blocked seats
- `schedule`: Airline, route, weekdays, local time, duration, base price per cabin
- `flight`: `schedule_id` + `date` unique, planned and current departure, gate, status, `version`
- `flight_cabin`: `capacity`, base price. Set when the flight is created, never changed. Sold seats are counted in Booking (F3).

The airport info has no table. It is a text file in English and Ukrainian that belongs to Flights.

`version` goes up with each change. That is how we notice two people editing at once.

## 9. Pages

- **Home:** Departures and arrivals, live
- **Airport screen**, `/board/screen`: The same board for big screens: full screen, large text, no menu. Switches between departures and arrivals every 15 seconds.
- **Flight:** Times, gate, status
- **Airport info:** Transport, terminal, questions and answers
- **Staff: schedules:** List and form
- **Staff: flights:** Today's flights with gate, delay and status

### The board without internet

The home page board also opens with no internet, and shows the last flights this browser saw.

```text
Anna opens the board at 18:32      →  the browser keeps a copy
        ↓
She loses the internet and opens it again
        ↓
She sees the copy, with "Last refreshed: 18:32"
        ↓
The internet is back               →  the board reloads, the note goes away
```

- The time is the last moment the board was surely up to date, in HTH local time. If that was another day, the date is shown too.
- The same happens when our api is down.
- Someone who has never opened the board online gets the browser's usual error.
- It uses a **service worker**: a small script the browser keeps, which can answer when the network can't.
- The script always asks the network first, and handles only the board and the files it needs. Everything else, such as login, the staff area and `/api/health`, goes past it. An old or broken script must never break the rest of the site.

## 10. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F2.1** Claude: tables, demo data
- **F2.2** **Owner, task A:** flight status rules
- **F2.3** Claude: schedules, nightly job, simulation clock
- **F2.4** Claude: endpoints, Socket.IO, cache
- **F2.5** Claude: staff pages, airport info
- **F2.6** **Owner, task B:** live board
- **F2.7** Claude: airport screen, reusing the live board
- **F2.8** Claude: the board without internet
- **F2.9** Both: e2e test, review, deploy

### Task A: flight status rules (backend, business rules)

Flights is a [simple module with rules](../architecture.md#inside-a-module), so there are no four folders yet. They come in F3.

In the small `Flight` class in `flight.rules.ts` write `changeStatus(next)`. It follows the arrows in section 3, throws `INVALID_STATUS_CHANGE` for anything else, and records what happened as an event.

**You learn:** rules live inside the object, not in the controller.

### Task B: live board (frontend)

A table with time, city, flight number, gate and status. Switch between departures and arrivals. Update a single row when `flight.updated` arrives. Show loading, empty and disconnected states.

**You learn:** TanStack Query together with live updates.

## 11. Tests

**Unit**

- Every allowed arrow, and a few forbidden ones

**Integration**

- Nightly job runs twice: no duplicate flights
- 08:15 stays 08:15 before and after the clock change
- Two workers run the clock: one event per change
- Airline A can't see airline B's flights in staff endpoints

**e2e**

- Staff change a gate, and a second browser sees it without reloading
- The airport screen switches to arrivals by itself
- Open the board, go offline, open it again: the same flights, with the time they were last refreshed
- Back online: the board is fresh, and the note is gone

## 12. Done when

- [ ] The board changes by itself while you watch
- [ ] A change made on one api copy reaches browsers on the other
- [ ] The board works in English and Ukrainian, with HTH local times
- [ ] The board opens without internet and says when it was last refreshed
