# F5. Cancel and refund

A passenger cancels a booking, or an airline cancels a whole flight. The money goes back.

**Starts with:** paid bookings (F4).
**Not included:** moving to another flight, cancelling only one passenger, Finance screens (tier 2).

## 1. What must always be true

1. A refund is never more than what was paid.
2. A payment is refunded at most once.
3. When an airline cancels, everybody gets everything back.
4. If the job stops halfway through a flight, it continues where it stopped.
5. Money goes back in the currency it was paid in.

## 2. The passenger cancels

```text
Passenger opens the cancel dialog
        ↓
api answers: you get back €150 of €200
        ↓
Passenger confirms
        ↓
api cancels the booking, releases the seats
and asks for a refund, all together
        ↓
Passenger sees "cancelled"
        ↓
A moment later, the worker sends the refund
to the payment stub
        ↓
Worker saves the ledger row and sends the email
```

How much comes back depends on the fare:

- **Basic:** Nothing
- **Standard:** Everything paid minus €50 per booking, never below zero
- **Flex:** Everything

For a booking in dollars, the €50 is converted with the rate saved in that booking.

Allowed until 24 hours before departure, and not after check-in.
Basic can still be cancelled. It frees the seat, and the page says clearly that no money comes back.

## 3. The airline cancels

```text
Staff cancel the flight
        ↓
The flight becomes Cancelled
        ↓
A job releases all open holds
        ↓
The job takes bookings, 50 at a time
        ↓
Each one: cancel, full refund, email
```

- Each booking has its own transaction, so one broken booking doesn't stop the rest.
- The job always picks bookings that aren't cancelled yet. So it can stop and start again at any time.
- If someone is paying at that moment, the payment finds no active hold and is refunded.

### A long delay

When a flight is delayed by more than 30 minutes, everyone who booked it gets an email with the new time. If the time changes again, they get another one. The same new time is never sent twice.

## 4. Refund states

```text
A new refund is Requested. From there:

Requested   →  Processing
Processing  →  Refunded
Processing  →  Failed       after 3 failed tries
Failed      →  Processing   staff try again
```

## 5. What can go wrong

- **Passenger clicks "Cancel" twice:** One cancellation, one refund
- **Passenger and airline cancel at the same moment:** The first one wins, and the booking is refunded once
- **Provider is down:** 3 tries with growing pauses, then `Failed`, visible to ops admins in Bull Board
- **Worker stops after the provider refunded:** The retry asks the provider first, and then only saves the result
- **Deadline passes while the dialog is open:** "This booking can no longer be cancelled"

## 6. Endpoints

- `GET /bookings`: My bookings
- `GET /bookings/{pnr}/cancellation`: Shows what would come back
- `POST /bookings/{pnr}/cancellation`: Cancels
- `POST /staff/flights/{id}/cancellation`: Airline cancels its flight, with a reason

**Errors**

- `404`: `BOOKING_NOT_FOUND`
- `409`: `CANCELLATION_CLOSED`, `ALREADY_CANCELLED`, `ALREADY_CHECKED_IN`

## 7. Tables

- `refund`: Created in F4. The job here sends it and updates `status` and `attempts`.
- `stub_refund`: `refund_id` unique, so the stub never pays back twice
- `ledger_entry`: One negative row per refund

`reason` is one of: passenger, airline, late payment.
F4 already creates refunds for late payments. The job written here sends them.

## 8. Pages

- **My bookings:** Upcoming and past, status, PDF
- **Booking:** Tickets, refund status, "Cancel"
- **Cancel dialog:** "You paid €200, you get back €150", confirm
- **Staff: flight:** "Cancel flight", which asks for the flight number to confirm
- **Account:** "Delete my account"

**Deleting an account** belongs here because it depends on bookings. It is refused while a flight is upcoming. Name, email and birth dates are erased everywhere, also in `email_log` and in old holds. The ticket PDFs are deleted from MinIO. Bookings and ledger rows stay without personal data, so the money still adds up.

Later features add their own part: boarding pass PDFs (F6) and chat messages (F8).

## 9. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F5.1** Claude: refund in the stub and its table
- **F5.2** **Owner, task A:** `RefundPolicy`
- **F5.3** Claude: cancel use case, refund job
- **F5.4** Claude: airline cancellation in batches, staff button, delay email
- **F5.5** Claude: deleting an account
- **F5.6** **Owner, task B:** my bookings and the cancel dialog
- **F5.7** Both: e2e test, review, deploy

### Task A: `RefundPolicy` (backend, DDD)

A function that takes the fare, the amount paid, the €50 fee already in the booking's currency, the reason and the time left, and returns the refund as `Money` or an error. It uses your class from F1.

**You learn:** a business rule with no database and no framework around it.

### Task B: my bookings (frontend)

The list with loading, empty and error states. The dialog that shows the amount before confirming. The list updates after cancelling.

**You learn:** refreshing data after a change, and confirming a dangerous action.

## 10. Tests

**Unit**

- Each fare, exactly 24 hours, a Standard booking cheaper than €50, a Standard booking in dollars

**Integration**

- 10 cancel requests at once: 1 refund
- Cancel a flight with 150 bookings, stop the worker halfway, start it again: 150 refunds
- Provider fails 3 times: `Failed`, then a retry succeeds
- Ledger: payments minus refunds is correct, for each currency
- Seats are back on sale
- Deleted account: no personal data left in tables or PDFs, ledger unchanged
- A 31-minute delay sends one email per booking, a 30-minute delay sends none

**e2e**

- Book Standard, cancel, see the amount, get the email

## 11. Done when

- [ ] Cancelling a full flight refunds every booking exactly once
- [ ] The amount shown before cancelling is the amount refunded
