---
name: api-security
description: Security rules for this project - permissions, airline separation, logging, personal data. Load before adding or changing an endpoint, socket event, login, role, log line, or anything that handles personal or card data.
---

# Security

- Check permissions in the API on every request. Someone else's data returns 404.
- Airline staff and gate agents see only their own airline.
- Login cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` on the live site. Requests that change something and socket connections are refused unless `Origin` is our own site. A `GET` never changes anything.
- Demo accounts can't change their password or email, invite staff, change roles or open Bull Board.
- Never log passwords, tokens or card numbers.
- Never collect passport numbers.

Roles are in `docs/decisions.md` under "People", rate limits under "Limits".
