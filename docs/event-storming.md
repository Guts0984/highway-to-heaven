# What happens in the airport

The whole life of a flight, from the airline's plan to the landing.

The words in **bold** are events. An event is something that already happened, such as "seats held". It can't be undone, only followed by another event.

## The short version

1. An airline plans a flight.
2. A passenger holds seats and pays.
3. The passenger checks in and boards.
4. The flight leaves.

Everything below is what happens at each step, and what happens when it goes wrong.

## 1. The flight goes on sale

- **Schedule created.** Airline staff plan a repeating flight, for example every Monday at 08:15.
- **Flight generated.** Every night, a job turns schedules into real flights for the next 30 days. Their seats go on sale.
- **Exchange rate updated.** A new euro to dollar rate came out. Dollar prices change, but held seats keep their old price.

## 2. The passenger buys a ticket

- **Seats held.** The passenger chose seats. They have 15 minutes to pay.
- **Payment succeeded.** The money arrived.
- **Booking confirmed.** The passenger gets a booking code, and a ticket by email.

If it goes wrong:

- **Payment declined.** The seats stay held, so the passenger can try another card.
- **Hold expired.** The 15 minutes ran out. The seats are released.

## 3. Someone changes their mind

- **Booking cancelled.** The passenger cancelled. The seats are released, and the fare decides how much money goes back.
- **Refund completed.** The money is back, and the passenger gets an email.
- **Refund failed.** It didn't work after 3 tries. Staff see it and try again.

## 4. Released seats find a new owner

- **Waitlist joined.** There were too few free seats, so the passenger waits in line.
- **Seats released.** Seats became free. The waitlist gets them first. Seats nobody there can use go back on sale.
- **Seats offered.** The next person who fits has 2 hours to pay.
- **Offer declined** or **offer expired.** The seats go to the next person in line.

## 5. The day of the flight

- **Passenger checked in.** They get a seat, if they didn't choose one, and a boarding pass.
- **Boarding opened.** The gate starts letting people in.
- **Passenger boarded.** The gate agent scanned the boarding pass. A second scan of the same pass is rejected.
- **Gate closed.** Nobody else can board.
- **Passenger marked no-show.** They never came to the gate. They get no money back.
- **Flight departed**, then **flight landed.**

The live board shows every change of the flight right away.

## 6. The flight itself changes

- **Gate changed.** Passengers who already checked in get a new boarding pass and an email.
- **Flight delayed.** The board shows the new time. If the delay is over 30 minutes, passengers get an email.
- **Flight cancelled.** The airline cancelled it. All holds and bookings are cancelled, the waitlist closes, and everyone gets all their money back.

## 7. Someone needs help

- **Agent requested.** The passenger asked the chat for a human. The chat goes into the queue for support agents.

## Rules nobody may break

1. A seat belongs to at most one person.
2. A cabin never sells more seats than it has.
3. One payment creates one booking, however often "Pay" is clicked.
4. A refund is never more than what was paid.
5. Released seats go to the waitlist before public sale.

Some rules still need a decision. They are listed under [Waiting for the owner](decisions.md#waiting-for-the-owner).
