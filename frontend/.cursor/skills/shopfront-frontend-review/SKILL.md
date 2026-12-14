---
name: shopfront-frontend-review
description: Reviews Shopfront frontend changes for API contract use, guest checkout, mobile-first UI, and plan display. Use when reviewing a frontend diff, pull request, or a change to dashboard, storefront, cart, or checkout screens.
---

# Frontend review

Read the root `AGENTS.md` and the `/docs` files that match the diff.

Check:

- UI stack stays React, TypeScript, Vite, Tailwind CSS, and shadcn/ui.
- Requests use documented `/api/v1` paths through the shared client.
- Seller pages require a session. The client does not send a store id as proof of ownership.
- Cart state is local. Checkout is guest cash on delivery and shows server totals.
- Plan usage is displayed from the API. The UI does not activate Pro by itself.
- Screens include loading, empty, and error states and work on a narrow viewport.
- No P1 or out-of-scope screen was added.
- No Prisma, database, or backend rule was copied into the frontend.

State each finding with the file and the doc it breaks. If the API spec has no field for the screen, call it a documentation gap.
