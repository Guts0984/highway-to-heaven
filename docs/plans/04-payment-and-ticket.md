# F4. Payment and ticket

A passenger with held seats pays and gets a ticket by email.

**Starts with:** a hold that is still valid (F3).
**Ends with:** a booking, one ticket per passenger, and an email with a PDF.
**Not included:** 3-D Secure, saved cards, paying in parts, payouts to airlines (tier 2).

## 1. What must always be true

1. One hold is paid at most once, whatever the user clicks.
2. Nobody is left having paid without either a ticket or a refund.
3. A declined card doesn't lose the seats. The passenger can retry until the 15 minutes end.
4. A failed email or PDF never cancels a booking.
5. Full card numbers are never stored or logged.

## 2. The normal path

```text
Browser sends the card to the payment stub
and gets back a token and the last 4 digits
        ↓
Browser asks our api to pay for the hold
        ↓
Step 1. api checks the hold and saves
        the payment as Processing
        ↓
Step 2. api asks the stub to charge the card
        ↓
Step 3. api saves booking, tickets, ledger
        and outbox, all together
        ↓
Passenger sees the booking code K7XQ2M
        ↓
A moment later, the worker makes the PDF,
stores it and sends the email
```

- **Steps 1 and 3 are two short transactions.** We never keep a database transaction open while waiting for the provider, because that would block the seats for everyone.
- **Step 3 saves everything or nothing.** Booking and Payments are separate modules, but they share one transaction here on purpose. Splitting it could leave someone paid without a booking.
- **The browser sends the card to the stub, not to our payment code**, as with real providers. Our code sees only a token.

## 3. Payment states

```text
A new payment is Processing. From there:

Processing  →  Succeeded   the provider took the money
Processing  →  Declined    the card was refused
Processing  →  Failed      the provider never got
                           the request
```

A finished payment never changes. A retry creates a new payment. Refunds have their own table (F5).

## 4. What can go wrong

- **Card declined:**
  - What we do: Payment becomes `Declined`, the hold stays
  - Passenger sees: "Card declined, try another one", timer still running
- **Double click on "Pay":**
  - What we do: Same `Idempotency-Key`, so the first answer is returned
  - Passenger sees: One booking
- **Two tabs pay at once:**
  - What we do: The database allows one active payment per hold
  - Passenger sees: "Payment is already in progress"
- **Hold expired before paying:**
  - What we do: Nothing is charged
  - Passenger sees: "Your seats were released, search again"
- **Hold expires while the provider is charging:**
  - What we do: **Proposal, not decided:** request a refund. The job that sends it comes in F5.
  - Passenger sees: "Too late, your money is on its way back"
- **Provider doesn't answer in 10 seconds:**
  - What we do: Payment stays `Processing`, the recovery job finishes it
  - Passenger sees: "We're checking your payment", page updates itself
- **Our api crashes after the charge:**
  - What we do: The recovery job finishes it
  - Passenger sees: The booking appears within about 3 minutes
- **PDF or email fails:**
  - What we do: Retried 5 times, then visible in Bull Board
  - Passenger sees: The booking is on the website anyway

**The recovery job** runs every minute. It takes payments that have been `Processing` for over 2 minutes, asks the provider what happened, and runs the same step 3. That is why step 3 must be safe to run twice.

**If the api crashes while paying,** the `Idempotency-Key` stays marked as running. Until that is cleared up, a retry gets `PAYMENT_IN_PROGRESS`, and the page keeps checking the payment. The recovery job then frees the key:

- There is a payment: the job finishes it and saves the answer for that key.
- There is no payment, because the crash came before step 1: the job deletes the key after 2 minutes, and the passenger can pay again.

## 5. Endpoints

- `POST /payment-stub/tokens`: Card number in, token and last 4 digits out
- `POST /holds/{holdId}/payments`: Pays. Needs `Idempotency-Key`.
- `GET /payments/{id}`: Current state, used while waiting
- `GET /bookings/{pnr}`: Booking with its tickets
- `GET /bookings/{pnr}/ticket.pdf`: Downloads the PDF

What paying can answer:

- `201`: Paid, returns the PNR
- `202`: Provider is slow, still checking
- `402` `PAYMENT_DECLINED`: Card refused
- `404` `HOLD_NOT_FOUND`: No such hold, or it belongs to someone else
- `409` `PASSENGERS_MISSING`: Names aren't filled in yet
- `409` `HOLD_EXPIRED`: Too late
- `409` `HOLD_ALREADY_PAID`: Already booked
- `409` `PAYMENT_IN_PROGRESS`: Another attempt is running
- `422` `IDEMPOTENCY_KEY_REUSED`: Same key, different request
- `429` `RATE_LIMITED`: Over 5 tries a minute

## 6. Tables

- `payment`:
  - Columns: `id`, `hold_id`, `idempotency_key`, `amount_cents`, `currency`, `status`, `card_last4`, `created_at`, `finished_at`
  - Protection: Only one `Processing` or `Succeeded` payment per hold
- `booking`:
  - Columns: `id`, `hold_id`, `user_id`, `flight_id`, `pnr`, `status`, `total_cents`, `currency`, `usd_rate`
  - Protection: `hold_id` and `pnr` are unique
- `ticket`:
  - Columns: `id`, `booking_id`, `number`, passenger's name and birth date, `fare`, `seat_number`, `status`
  - Protection: `number` is unique
- `refund`:
  - Columns: `payment_id`, `amount_cents`, `currency`, `reason`, `status`, `attempts`
  - Protection: `payment_id` is unique. F4 only saves requests, F5 sends them.
- `ledger_entry`:
  - Columns: `id`, `type`, `amount_cents`, `currency`, `source_id`, `created_at`
  - Protection: `type` + `source_id` is unique, rows are never changed
- `idempotency_key`:
  - Columns: `user_id`, `key`, `request_hash`, `response`, `expires_at`
  - Protection: `user_id` + `key` is unique
- `stub_charge`:
  - Columns: `payment_id`, `amount_cents`, `currency`, `result`
  - Protection: `payment_id` is unique, so the stub never charges twice

**Good to know**

- **Currency:** copied from the hold, never chosen again while paying. Ledger totals are always counted per currency.
- **PNR:** 6 random letters and digits, without `0`, `O`, `1` and `I`, which look alike. If one is taken, we try another.
- **Ticket number:** 13 digits, 3 for the airline and 10 counting up.

## 7. The payment stub

It behaves like a real provider but moves no money. It sits behind `PaymentProviderPort`, with two methods: `charge` and `getCharge`.

Test cards:

- `4242 4242 4242 4242`: Succeeds
- `4000 0000 0000 0002`: Declined
- **Anything else:** Rejected in the browser, before it is sent

The last one matters: the site is public, and nobody should be able to submit a real card. The page also says "Demo: use a test card".

## 8. After the payment

Two jobs run in the worker:

- `ticket-pdf`:
  - Does: Creates the PDF in the user's language, stores it in MinIO
  - Safe to run twice because: It overwrites the same file
- `ticket-email`:
  - Does: Sends the email with the PDF
  - Safe to run twice because: `email_log` shows it was already sent

**Good to know**

- The email job starts only when the PDF is ready.
- PDFs are made with a light library, not a hidden browser, because the server has little memory. The font must support Ukrainian.
- If the worker dies in the moment between sending and writing the log, the email goes out twice. That is rare and harmless.

## 9. The payment page

Shows the flight, passengers, price breakdown, countdown and card form.

- **Ready:** "Pay €120.50" or "Pay $132.55" is active
- **Paying:** Button disabled, "Paying…"
- **Declined:** Error next to the card field, form stays filled except the card
- **Checking:** Asks for the state every 2 seconds
- **Timer at zero:** Form closes, link back to search
- **Paid:** Confirmation page with the PNR and a PDF button

The `Idempotency-Key` is created with the form and kept if the network fails. After a decline, the page makes a new one.

## 10. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F4.1** Claude: tables and migration
- **F4.2** Claude: `Payment` class with its states. A finished example to learn from
- **F4.3** Claude: payment stub behind its port
- **F4.4** Claude: `PayForHold` use case: steps 1 to 3 from the normal path
- **F4.5** **Owner, task A:** idempotency
- **F4.6** Claude: recovery job, PDF job, email job
- **F4.7** Claude: endpoints and API client, confirmation page
- **F4.8** **Owner, task B:** payment form
- **F4.9** Both: e2e test, review, deploy

### Task A: idempotency (backend)

Write `IdempotencyService.run(userId, key, request, action)`:

1. New key: run the action, save its answer, return it.
2. Known key, same request: return the saved answer without running the action.
3. Known key, different request: throw `IDEMPOTENCY_KEY_REUSED`.
4. Known key, still running: throw `PAYMENT_IN_PROGRESS`.

**You learn:** why "check, then insert" breaks when two requests arrive together, and how a unique key in the database fixes it.

### Task B: payment form (frontend)

Build the card form with React Hook Form: validation, the "Pay" button, and the Ready, Paying and Declined states from section 9.

**You learn:** forms, API mutations, and showing the right message for each error code.

## 11. Tests

**Unit**

- A finished payment can't change state. PNR and ticket number formats.

**Integration**

- 10 identical requests at once create 1 payment, 1 booking, 1 ledger row
- Two different keys for one hold: only one is charged
- Decline, then retry with a good card: booked
- Hold expires during the charge: no booking, a refund is requested
- Provider times out: the recovery job finishes the booking
- The api crashes before and after the charge: the same key works again within about 3 minutes, and nobody is charged twice
- Email job runs twice: one email
- Someone else's hold, booking or PDF: `404`

**e2e**

- Search, hold, declined card, good card, confirmation, email in Mailpit with a PDF

## 12. Done when

- [ ] All tests above pass in CI
- [ ] The page and email work in English and Ukrainian
- [ ] The logs of a test payment contain no card number
- [ ] Wiping Redis right after paying still delivers the email
- [ ] It works on `litachok.portfoliostore.net`
