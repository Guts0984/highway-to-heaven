# Ubiquitous language

Inside one part of the business, a word has one meaning: in conversation, in code and in the database.
Another part may use the same word differently. For Flights a cabin is a part of the plane, for Booking it is seats to sell.

## Flights

| Word     | Meaning           | Example               |
| -------- | ----------------- | --------------------- |
| Schedule | Repeating plan    | NG 101, every Monday  |
| Flight   | One departure     | NG 101, January 4     |
| Cabin    | Part of the plane | Economy, Business     |

Say "cabin", never "class".

## Booking

| Word      | Meaning                | Example               |
| --------- | ---------------------- | --------------------- |
| Inventory | Seats a cabin can sell | 120 of 180 taken      |
| Fare      | Rules you buy          | Basic, Standard, Flex |
| Price     | Cents and a currency   | 12050 EUR = €120.50   |
| Hold      | Seats kept, not paid   | 2 seats, 15 minutes   |
| Booking   | Paid tickets           | 1 to 9 passengers     |
| PNR       | Code of a booking      | K7XQ2M                |
| Ticket    | One person's trip      | Anna on NG 101        |
| Release   | Give seats back        | A hold ran out        |

Say "hold", never "reservation". Say "booking", never "order".
A PNR is not the booking's ID in the database.

## Waitlist (part of Booking)

| Word          | Meaning             | Example           |
| ------------- | ------------------- | ----------------- |
| Waitlist      | Line for freed seats | Economy on NG 101 |
| Entry         | Place in the line   | Anna, 2 seats     |
| Offer         | Seats for one entry | Open for 2 hours  |
| Virtual queue | Wait before a sale  | 50 let in at once |

The virtual queue is not the waitlist.

## Airport

| Word          | Meaning            | Example            |
| ------------- | ------------------ | ------------------ |
| Check-in      | Confirm you'll fly | Anna gets seat 14C |
| Boarding pass | QR code for gate   | After check-in     |
| Boarded       | Pass was scanned   | Anna is on board   |
| No-show       | Pass not scanned   | The gate closed    |

A boarding pass is not a ticket.

## Money

| Word       | Meaning             | Example             |
| ---------- | ------------------- | ------------------- |
| Currency   | Euros or dollars    | EUR, USD            |
| Rate       | Dollars for €1      | 1.0695, from the ECB |
| Payment    | Passenger pays us   | €200                |
| Refund     | Money back to them  | €150                |
| Commission | The airport's share | 10%, so €20         |
| Payout     | The airline's share | €180, sent weekly   |
| Ledger     | All money moves     | Rows are only added |

## People

| Word       | Meaning               | Example            |
| ---------- | --------------------- | ------------------ |
| User       | Has a login           | Anna's account     |
| Passenger  | Flies, maybe no login | Anna's father      |
| Membership | Role in a company     | Agent at airline X |
