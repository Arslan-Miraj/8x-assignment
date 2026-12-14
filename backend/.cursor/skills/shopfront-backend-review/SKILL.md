---
name: shopfront-backend-review
description: Reviews NestJS backend changes for Shopfront tenant isolation, validation, error handling, plan limits, and tests. Use when reviewing a backend diff, pull request, or a change to auth, stores, products, orders, or subscriptions.
---

# Backend review

Read the root `AGENTS.md` and the `/docs` files that match the diff. Report only issues you can point to in the change.

Check:

- Seller routes require JWT. Public routes match `docs/06-API-SPECIFICATION.md`.
- Store scope comes from the authenticated user, inside the query, not from a client store id and not after loading an arbitrary row.
- Bodies and query parameters are validated. Errors use a consistent shape and do not leak `passwordHash`.
- Order writes are transactional and snapshot name and price. Client prices are ignored.
- Plan limits are enforced in the API. Frontend payment success does not activate Pro.
- New persistence uses Prisma and decimal money. No alternate ORM.
- Tests cover the changed behavior and cross-store access when store-owned data is involved.
- No P1 or out-of-scope feature was added.

State each finding with the file and the doc it breaks. If the spec is silent, call it a documentation gap, not a code defect.
