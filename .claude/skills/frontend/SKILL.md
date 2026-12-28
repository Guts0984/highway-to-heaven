---
name: frontend
description: Frontend rules for this project - Feature-Sliced Design, generated API client, translations. Load before writing, planning or reviewing code in apps/web, including the staff area, and for passenger texts in emails and PDFs.
---

# Frontend

- Feature-Sliced Design: a layer imports only from layers below it.
- Call the API only through the client generated from OpenAPI.
- Passenger texts, emails and PDFs exist in English and Ukrainian. `/staff` is English only.
