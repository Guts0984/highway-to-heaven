# F7. Waitlist

A cabin has too few free seats. People wait in line, and freed seats go to them first.

**Starts with:** holds (F3), payment (F4), cancellations (F5).
**Not included:** paying to move ahead, waiting for several flights with one entry.

## 1. What must always be true

1. Freed seats go to the waitlist before public sale.
2. The line is first come, first served.
3. A seat is offered to one person at a time.
4. Wiping Redis doesn't change the order.

## 2. The normal path

```text
Passenger joins: 2 seats in Economy
        ↓
"You are number 3"
        ↓
Someone else cancels
        ↓
api frees the seats, finds the next person
and holds the seats for them
        ↓
worker emails: "Seats for you, 2 hours to pay"
        ↓
Passenger accepts and chooses a fare
        ↓
Payment page (F4)
```

## 3. Who is next

We go through the line from the front. Whoever needs no more seats than are free gets an offer.
Someone who needs more is **skipped but keeps their place**.

Example with 3 free seats:

```text
Place 1 needs 4  →  skipped, stays first
Place 2 needs 2  →  offer, 1 seat left
Place 3 needs 2  →  skipped
Place 4 needs 1  →  offer, 0 left
```

"Free" means all free seats in the cabin, also those already on public sale. Seats that nobody can use go on public sale.

**Why nobody can jump in:** releasing seats and making offers happen in one transaction that locks the cabin's `cabin_inventory` row. A normal buyer waits those few milliseconds and then sees only what is left.
That's why the waitlist is part of the Booking module, not a module of its own.

## 4. Life of an entry

```text
A new entry is Waiting. From there:

Waiting  →  Offered    seats were found
Waiting  →  Left       the passenger leaves
Waiting  →  Closed     6 hours before departure
Offered  →  Accepted   paid
Offered  →  Declined
Offered  →  Expired    2 hours passed
```

An **offer is a normal hold** with 2 hours instead of 15 minutes. So expiry, payment and release already work.
After a decline or an expired offer, the entry is finished and the next person is asked. They may join again at the end.

The price and the dollar rate are fixed when the offer is made. The passenger chooses the fare and the currency when accepting.

## 5. What can go wrong

- **Joining while there are enough seats for the group:** "There are still seats", with a link to book
- **1 seat is free, but the group needs 2:** They can join the waitlist
- **An offer comes while the passenger is already holding seats on that flight:** They keep both and decide which to pay for
- **Joining twice:** They see the entry they already have
- **Offer comes in at the closing time:** Offers already made stay valid for their full 2 hours
- **Offer accepted in two tabs:** Both show the same hold
- **Flight cancelled:** The waitlist closes first, and only then are seats released. So nobody gets an offer for a cancelled flight.
- **Offer email fails:** The offer also shows on the website

## 6. Endpoints

- `POST /flights/{id}/waitlist`: Join with cabin and number of seats
- `GET /waitlist`: My entries with place in line
- `DELETE /waitlist/{id}`: Leave
- `POST /waitlist/{id}/accept`: Choose the fare, extras and currency, continue to payment
- `POST /waitlist/{id}/decline`: Decline

**Errors**

- `409`: `ENOUGH_SEATS_FREE`, `WAITLIST_CLOSED`, `OFFER_EXPIRED`

**Live:** `waitlist.offered` goes to that passenger only.

## 7. Tables

- `waitlist_entry`: `position` counts up, `seats`, `status`. One open entry per user and flight.
- `hold`: New: `kind` (checkout or offer) and `waitlist_entry_id`. The unique index now allows one active hold of each kind per user and flight.

## 8. Pages

- **Flight:** "Not enough seats. Join the waitlist" instead of "Book".
- **My waitlist:** Place in line, or the offer with its countdown
- **Offer:** Seats, price for each fare, accept, decline

## 9. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F7.1** Claude: tables, joining and leaving
- **F7.2** **Owner, task A:** who is next
- **F7.3** Claude: connects it to releasing seats, offers, emails, closing
- **F7.4** **Owner, task B:** waitlist button and offer page
- **F7.5** Both: e2e test, review, deploy

### Task A: who is next (backend, DDD)

A function that takes the line and the number of free seats and returns who gets an offer, as in section 3.

**You learn:** keeping a rule separate from locks and databases, so it can be tested with a simple list.

### Task B: offer page (frontend)

The button with its states: join, waiting, offered, closed. The offer page with fares and countdown, reusing the one from F3.

**You learn:** reusing components, and reacting to a live message.

## 10. Tests

**Unit**

- The example from section 3, an empty line, nobody fits

**Integration**

- 20 buyers try while a seat is freed: the waitlist gets it
- Offer expires: the next person is asked
- A cancelled flight sends no offers
- A group of 2 joins while 1 seat is free, another is freed: they get both
- Redis is wiped: order and offers are unchanged
- The release runs twice: one offer

**e2e**

- Sold-out flight, A joins, B cancels, A gets the offer and pays

## 11. Done when

- [ ] A cancelled seat reaches the first person who fits, without staff
- [ ] An ignored offer moves on by itself after 2 hours
