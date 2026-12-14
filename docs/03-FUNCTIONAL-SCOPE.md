
# Functional Scope

## P0 — Must Have

### Seller
- Registration and login.
- Store onboarding.
- Store customization.
- Product CRUD.
- Product variants.
- Order dashboard.
- Point of sale. The seller adds a cash pickup or delivery order from the store's collections. Looking up one customer by phone is part of that screen. The full customer list stays on Pro.
- Order status management.
- Order receipt printing.
- Subscription limits.

### Customer
- Public storefront.
- Product catalogue.
- Product details.
- Shopping cart.
- Guest checkout.
- Cash on Delivery.
- Order confirmation.

### Platform
- Multi-tenant architecture.
- Product ownership validation.
- Free and Pro plans.
- Upgrade/paywall experience.

## Shown as upcoming, not built

The seller sidebar lists these. They are not implemented.

- WhatsApp. Manage the store's WhatsApp from the dashboard.
- WhatsApp marketing.
- Custom domains.
- Promotions.

Sales analytics, Customers, and Riders in the seller sidebar open only when the store's subscription is `active` on Pro or Enterprise. Enterprise is the custom plan. A Free seller sees the upgrade prompt. `GET /analytics` and `GET /customers` return 403 for any other plan. The customers screen searches on the left and adds a customer on the right. Each row shows a count, starting at 1 for the first customer added, and the rows run in that order. The list is 10 rows a page. The row menu edits the name, WhatsApp number, and address. The riders screen uses the same header, count, and page size. The row menu edits the rider name, phone, and status. Choosing Pro on the billing screen assigns Pro without a charge until payment is configured.

## P1 — Only After P0

- CSV order export.
- Advanced search and filters.
- Customer history. A checkout already saves the customer's name, WhatsApp number, and address, unique by WhatsApp number for that store. The Pro customers screen lists those records, shows a count starting at 1, and can add or edit the name, WhatsApp number, and address. A full history of each customer's orders is still P1.
- Additional storefront customization.

## Out of Scope

- Instagram integration.
- Courier integrations.
- Drag-and-drop website builder.
- Marketplace discovery.
- AI features.
- Inventory forecasting.
- Online payment processing in production.

## Scope Rules

- P0 features must work end-to-end.
- P1 features must not delay P0.
- Do not introduce features without clear assignment value.
- Avoid unnecessary abstractions.
