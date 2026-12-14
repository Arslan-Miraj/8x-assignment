---
name: shopfront-seller-api
description: Implements Shopfront authenticated seller APIs for registration, login, store settings, products, categories, seller orders, and subscriptions. Use when adding or changing a seller endpoint, guard, DTO, or seller module in the NestJS backend.
---

# Seller API

## Steps

1. Read `docs/02-PRODUCT-REQUIREMENTS.md`, `docs/03-FUNCTIONAL-SCOPE.md`, `docs/06-API-SPECIFICATION.md`, and `docs/08-MONETIZATION.md`.
2. Confirm the route exists in the API spec and is P0. If it is missing or P1, stop and record the gap in `docs/10-PROGRESS-TRACKER.md`.
3. Follow the Nest skills already in `backend/.cursor/skills` for framework mechanics. Follow `/docs` for behavior.
4. Require a Bearer JWT. Load the store from that user. Scope every seller query by that store.
5. Validate the body and query with DTOs. Map unique-constraint failures to a conflict response.
6. Enforce the documented plan limit on the server when publishing products or using a Pro-only action.
7. Add a focused Vitest test, including a cross-store rejection when the handler touches store-owned data.
8. Update Swagger and `docs/10-PROGRESS-TRACKER.md`.

## Stop rather than invent

Do not add fields, status enums, or upload routes that the API spec does not list. Image storage is Cloudinary in the architecture doc; the upload contract is not specified yet.
