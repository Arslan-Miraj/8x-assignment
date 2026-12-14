---
name: shopfront-seller-ui
description: Builds Shopfront seller screens for registration, login, onboarding, products, store settings, orders, and subscription. Use when adding or changing a dashboard page, seller form, or authenticated route in the frontend.
---

# Seller UI

Seller dashboard screens live in `src/apps/admin`.

## Steps

1. Read `docs/02-PRODUCT-REQUIREMENTS.md`, `docs/03-FUNCTIONAL-SCOPE.md`, `docs/07-USER-FLOWS.md`, and `docs/08-MONETIZATION.md`.
2. Build only a P0 screen. If the flow needs data the API spec does not expose, stop and record the gap.
3. Use Tailwind CSS and shadcn/ui. Add them first if this scaffold still lacks them.
4. Unauthenticated visitors cannot reach dashboard routes.
5. Show the current plan and product usage from the API. An upgrade action calls the documented subscription checkout. Do not mark Pro active from a client-side payment result.
6. Include loading, empty, and error states. Keep the layout usable on a phone.
7. Check the seller cases in `docs/09-TESTING-STRATEGY.md` that this screen touches.
8. Update `docs/10-PROGRESS-TRACKER.md` when a frontend phase item is done.

## Do not add

Analytics, CSV export, customer history, or extra branding controls while they remain P1.
