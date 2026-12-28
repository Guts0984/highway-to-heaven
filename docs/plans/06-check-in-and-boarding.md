# F6. Check-in and boarding

A passenger checks in, gets a boarding pass, and the gate agent scans it.

**Starts with:** bookings with tickets (F4).
**Not included:** luggage, changing seats after check-in, scanning without internet.

## 1. What must always be true

1. After check-in, every passenger has their own seat.
2. A boarding pass can't be forged.
3. A boarding pass works once.
4. Gate agents handle only their own airline's flights.

## 2. The normal path

```text
Email: check-in is open
        ↓
Passenger checks in the whole booking
        ↓
Passengers without a seat get one
        ↓
Everyone gets a boarding pass, PDF and QR code
        ↓
Gate agent scans it
        ↓
Boarded

Not scanned when the gate closes  →  No-show
```

When it happens:

- **24 hours before:** Check-in opens, reminder email
- **1 hour before:** Check-in closes
- **Boarding starts:** Scanning is possible
- **Gate closes:** Everyone not scanned becomes a no-show, no refund

Everyone in a booking checks in together. Tickets bought less than 24 hours before get no reminder, because the ticket email already has the link.

## 3. Assigning seats

1. Passengers who chose a seat keep it.
2. The others get seats next to each other in one row.
3. If that isn't possible, they get the free seats closest together.

Two bookings may pick the same free seat at once. The database refuses the second, which then tries again with the seats that are left.
Seats and tickets belong to Booking, so check-in reads and changes them through Booking's public interface. Closing the gate goes through Flights in the same way.

## 4. The QR code

It contains the ticket ID, flight ID, seat and a **signature** made with a secret key only the server knows. Changing one letter makes the signature wrong.

The gate isn't in the QR code, so an old pass still works after a gate change. The passenger gets a new PDF anyway, because the gate is printed on it.

## 5. What the scanner shows

**Green**

- Name and seat: boarded

**Red**

- "Already scanned at 08:02": second scan
- "Wrong flight: NG 205": the pass is for another flight
- "Not valid": wrong signature
- "Booking cancelled"

**Yellow**

- "Not checked in": the agent typed a ticket number, but there is no boarding pass yet
- "Boarding isn't open": too early or too late

If the camera doesn't work, the agent types the ticket number.
Browsers allow the camera only over HTTPS or on `localhost`. So testing with a phone happens on the deployed site.

## 6. What can go wrong

- **Two agents scan the same pass at once:** One sees green, the other red
- **PDF job is late:** The page shows the QR code right away, the PDF follows
- **Flight delayed after check-in:** Check-in stays valid, new times on the page
- **Airline cancels after check-in:** Full refund as in F5, the pass stops working

## 7. Endpoints

- `POST /bookings/{pnr}/check-in`: Checks everybody in
- `GET /tickets/{number}/boarding-pass`: QR code and details
- `GET /tickets/{number}/boarding-pass.pdf`: PDF
- `GET /staff/flights/{id}/passengers`: List with status
- `POST /staff/flights/{id}/scans`: Scans a pass
- `POST /staff/flights/{id}/close-gate`: Closes the gate

**Errors**

- `409`: `CHECK_IN_NOT_OPEN`, `CHECK_IN_CLOSED`, `ALREADY_CHECKED_IN`
- `409`: `ALREADY_BOARDED`, `WRONG_FLIGHT`, `BOARDING_NOT_OPEN`, `NOT_CHECKED_IN`
- `422`: `INVALID_BOARDING_PASS`

## 8. Tables

- `ticket`: Status: `Confirmed`, `CheckedIn`, `Boarded`, `NoShow`, `Cancelled`
- `boarding_pass`: `ticket_id` unique, PDF file, gate printed on it
- `scan`: Every attempt: who, when, result

## 9. Pages

- **Check-in:** Passengers, seats, confirm, boarding passes
- **Boarding pass:** Large QR code for the phone
- **Staff: gate:** Scanner, "87 of 120 boarded", passenger list, "Close gate"

## 10. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F6.1** Claude: tables, ticket states
- **F6.2** **Owner, task A:** seat assignment
- **F6.3** Claude: check-in, reminder, QR signature, PDF. Deleting an account also deletes the PDF
- **F6.4** **Owner, task B:** check-in page
- **F6.5** Claude: scanner, passenger list, gate closing, no-shows
- **F6.6** Both: e2e test, review, deploy

### Task A: seat assignment (backend)

A function that takes the free seats and the group size and returns the seats, following section 3.

**You learn:** solving a small puzzle step by step, with tests for the edge cases.

### Task B: check-in page (frontend)

Three steps: passengers, seats, boarding passes. Shows clearly why check-in isn't possible yet, with the opening time.

**You learn:** a page with several steps, and showing dates in the right time zone.

## 11. Tests

**Unit**

- Group of 3 with free rows, with only single seats left, with nothing left
- A changed QR code is refused

**Integration**

- 20 bookings check in at once: nobody shares a seat
- Two scans at once: one succeeds
- A ticket that isn't checked in is refused at the gate
- Gate closes: no-shows are marked, boarded people aren't
- Agent of airline A can't scan for airline B

**e2e**

- Book a flight for today, check in, enter the ticket number at the gate, see green

## 12. Done when

- [ ] A phone scans a real boarding pass on the deployed site
- [ ] The second scan of the same pass is red
- [ ] A gate change sends a new boarding pass
