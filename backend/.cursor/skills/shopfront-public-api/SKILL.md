---
name: shopfront-public-api
description: Implements Shopfront public storefront reads and guest cash-on-delivery checkout. Use when adding or changing a public store, public product, or public order endpoint in the NestJS backend.
---

# Public API

## Steps

1. Read `docs/06-API-SPECIFICATION.md`, `docs/07-USER-FLOWS.md`, and the order rules in `docs/05-DATABASE-DESIGN.md`.
2. Resolve the store by slug. Unpublished stores and unpublished products stay hidden.
3. Do not require a customer account. Checkout collects only the customer fields in the user flow, and payment is cash on delivery.
4. Ignore client prices and quantities that fail validation. Load the current product server-side, then snapshot name and unit price onto the order item.
5. Create the order and its items in one database transaction.
6. A repeated submit must not create a second order. If `/docs` still has no idempotency contract, record the gap and stop before choosing a mechanism.
7. Test invalid customer input, price tampering, cross-store product injection, and unpublished visibility from `docs/09-TESTING-STRATEGY.md`.

## Out of scope

No online payment capture, courier booking, or customer accounts on these routes.
