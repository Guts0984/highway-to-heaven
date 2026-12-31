# F9. Load practice

We send a lot of traffic to our own app, find the slowest part, fix it and measure again. We also compare one api copy with two.

**Starts with:** login (F1), search and holds (F3). It is built last, when the app is complete.
**Not included:** load on the live site, dashboards (Grafana is tier 2), paid load services.

## 1. What must always be true

1. Load runs only on your computer, never on the server. Other sites live there.
2. It has its own database, never the development or test one.
3. Between two runs we compare, only one thing changes.
4. We write down what we expect before each run, and what really happened after it.

## 2. The words

- **Throughput:** how many requests per second get an answer.
- **Latency:** how long one answer takes.
- **p95:** 95 of 100 requests are at least this fast. An average hides the slow ones, p95 shows them.
- **Bottleneck:** the part that is full first. Making anything else faster doesn't help.
- **Saturation:** the point where more traffic gives only longer waiting, not more answers.

## 3. The setup

```text
k6 plays hundreds of visitors
        ↓
nginx shares the requests between the copies
        ↓
api-1, and api-2 when we switch it on
        ↓
Postgres and Redis
```

- **k6** is a free program that sends traffic. A test is a short script, and it runs in Docker.
- `compose.load.yaml` is a separate project, with production images, like on the server.
- Each api copy gets one CPU core. Without a limit, one copy could use more of the computer and the comparison would mean little.
- k6 gets its own cores, so it doesn't slow down the app it measures.
- The rate limits are raised here. Otherwise nginx would refuse almost everything, because all the traffic comes from one IP.
- The database is filled with many flights, users and bookings. An empty one is always fast.

**One run:** close other heavy programs, warm up for 10 seconds, measure for 30 seconds. Repeat it 3 times and take the middle result.

## 4. What we send

Each one is limited by something different:

- **Health:** almost no work. Shows the highest speed nginx and Node can reach.
- **Search:** mostly answered from the Redis cache.
- **Seat map:** always asks Postgres.
- **Login:** checking a password is heavy for the CPU on purpose.
- **Holding seats, different flights:** many small writes.
- **Holding seats, one flight:** everybody waits for the same row in `cabin_inventory`.

## 5. One copy or two

We run every test from section 4 twice: first with `api-2` stopped, then with both copies. These are our guesses, and the runs show if they are right:

| Test              | Guess with two copies        |
| ----------------- | ---------------------------- |
| Health            | Almost twice as many         |
| Search            | Almost twice as many         |
| Login             | Almost twice as many         |
| Seat map          | More, until Postgres is full |
| Holds, one flight | No real difference           |

**The lesson:** a second copy helps only when the api is the bottleneck. If Postgres is, two copies just wait for it together.

Then we stop one copy in the middle of a run, and see how many requests fail and how long the site stays slower.

## 6. How to find a bottleneck

```text
Raise the traffic step by step until p95 jumps
        ↓
See which part is full
        ↓
Fix that one thing
        ↓
Run the same test again and compare
```

**Where to look**

- **An api copy uses its whole core:** the Node code. A CPU profile shows which function.
- **The api is calm, but answers are slow:** it waits for something, usually Postgres.
- **Requests wait for a database connection:** the pool is too small, or queries hold connections too long.
- **Postgres uses a lot of CPU:** `pg_stat_statements` lists the most expensive queries, and `EXPLAIN ANALYZE` shows why one is slow. Often an index is missing.
- **Postgres is calm, but queries wait:** a lock. `pg_stat_activity` shows who waits.

## 7. Benches

A load test measures the whole app, a **bench** measures one function. We bench the price calculation and the seat map with `vitest bench`.

The result usually shows that such a function takes far less time than one database query, so making it faster wouldn't help any passenger.

## 8. What can go wrong

- **The computer is the bottleneck, not the app:** check that k6 itself isn't using all of its cores.
- **Results jump between runs:** a difference under 10% counts as no difference.
- **Fast answers that are errors:** a run counts only if at least 99% of the answers are correct. "Seat already held" is a correct answer.
- **Numbers from here don't match the server:** they never will. We compare runs with each other, and don't promise the server's speed.

## 9. Files

- `compose.load.yaml`: the separate project
- `tests/load/`: k6 scripts and the script that fills the database
- `docs/load-results.md`: for each run, the guess, the numbers and what we learned
- `pnpm load <test> --copies 1`: starts everything, runs one test, prints the result and cleans up

CI doesn't run load tests. GitHub's computers are shared, so the numbers would be random.

## 10. Who builds what, in order

A finished step gets **Done** at the end of its line.

- **F9.1** Claude: `compose.load.yaml`, the data, the `pnpm load` command, the health and search tests as examples
- **F9.2** **Owner, task A:** load test for holding seats
- **F9.3** Both: one copy or two, and stopping a copy in the middle
- **F9.4** Claude: benches, and the tools from section 6
- **F9.5** **Owner, task B:** find a bottleneck and fix it
- **F9.6** Both: write the results, review, deploy the fix

### Task A: load test for holding seats (backend)

A k6 script in which many logged-in passengers hold seats, once on different flights and once all on the same one. It counts `409` as a correct answer and anything else unexpected as an error.

**You learn:** describing realistic traffic, and seeing a database lock from the outside.

### Task B: find and fix a bottleneck (backend)

Claude picks a slow request and doesn't tell you the reason. You find it with the steps in section 6, fix it, and show the numbers before and after.

**You learn:** measuring before changing anything.

## 11. Tests

- After every run with holds: no seat is sold twice, and `taken` matches the real number of seats.
- All earlier tests still pass after the fix.
- `pnpm load` refuses to run against any address other than its own project.

## 12. Done when

- [ ] One command runs a load test and cleans up after itself
- [ ] The results show one copy and two copies side by side, with the reason for the difference
- [ ] One real bottleneck is fixed, with numbers before and after
