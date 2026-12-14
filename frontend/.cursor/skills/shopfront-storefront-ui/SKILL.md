---
name: shopfront-storefront-ui
description: Builds the Shopfront public storefront, product details, cart, and guest cash-on-delivery checkout. Use when adding or changing a public store page, catalogue, cart, or checkout flow in the frontend.
---

# Storefront UI

The public ordering site lives in `src/apps/guest`. The Shopfront landing page lives in `src/apps/storefront`.

## Steps

1. Read the customer requirements, the customer flows, and the public routes in `docs/02-PRODUCT-REQUIREMENTS.md`, `docs/07-USER-FLOWS.md`, and `docs/06-API-SPECIFICATION.md`.
2. Load the store by slug. Hide unpublished stores and products.
3. Keep the cart in client state. Variant choice and quantity edits stay local until checkout.
4. Checkout collects name, phone, and delivery address, selects cash on delivery, and posts the public order endpoint.
5. Display the confirmation and order number from the API response. Do not invent an order number in the client.
6. Send product and variant identity only. Ignore any local price when placing the order. Render totals from the response.
7. Block a double submit while the request is in flight, and still rely on the API to reject a duplicate order.
8. Check the shopping, checkout, and UI cases in `docs/09-TESTING-STRATEGY.md`.

No customer login, online payment form, or courier step.
