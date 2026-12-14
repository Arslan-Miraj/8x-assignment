
# Progress Tracker

## Project Status
Current Phase: Backend
Overall Status: In Progress

## Phase 1 — Setup
- [x] Repository initialized.
- [x] Frontend configured.
- [x] Backend configured.
- [x] Database connected.
- [x] Prisma configured.
- [x] Documentation completed.
- [x] Cursor rules configured.
- [x] Cursor skills configured.

## Phase 2 — Backend
- [x] Authentication.
- [ ] Store management. `POST /stores`, `GET /stores/me`, and `PATCH /stores/me` create, read, and update the authenticated seller's store. `GET /stores/slug-availability` checks whether a store link is free. The public store route is still unnamed beyond the path.
- [x] Collections.
- [x] Product, ProductVariant, and ProductImage tables.
- [x] Customization groups and choices. A group is `SINGLE` or `MULTIPLE`. A choice stores an additional charge.
- [ ] Product management API.
- [x] Image upload. A collection stores one image. A product image list uses the first image as the featured image.
- [ ] Public storefront APIs.
- [x] Checkout and order creation. `POST /public/orders` creates a cash-on-delivery order for a published store. The server prices the items. A repeated request can still create another order.
- [x] Order management.
- [ ] Subscription management. `GET /subscriptions/me` returns the authenticated seller's plan name, status, and product limit. `POST /subscriptions/me` sets that store to Free or Pro. Choosing Pro does not charge the seller. `GET /subscriptions/plans` and `POST /subscriptions/checkout` are not implemented.

## Phase 3 — Frontend
- [x] Authentication screens. `/admin/login` asks for email, then password. Forgot password emails a 6-digit code, then asks for a new password and a confirmation. A match stores the access token and opens `/admin`. Log out is in the dashboard header. It clears the stored access token and opens `/admin/login`.
- [ ] Seller onboarding. `/admin/register` asks for account, business, brand, and store link, one field at a time. Account is name, email, emailed verification code, password, and confirm password. Confirming the password calls `POST /auth/register` and stores the access token. Open your store uploads the logo when one was chosen, then calls `POST /stores`, then opens `/admin`. Description, logo, and primary color show Skip. Log in is a separate screen.
- [x] Landing page.
- [x] Seller dashboard shell.
- [x] Dashboard. Today's figures, recent orders, and best sellers come from the seller's orders. The store badge shows published or unpublished.
- [x] Collections screen, including one image per collection.
- [x] Products screen with images, variants, and customization groups. Each variant has its own selling price. A choice adds an extra charge. Saving publishes the product on the seller's store. A Free plan cannot publish an 11th product. Sample products are not seeded. The featured flag is saved. Preparation time stays on the screen and is not saved.
- [x] Store customization. Favicon, admin panel name, and admin panel logo are Pro. The Free plan shows that card as locked. The cards start closed. The screen edits the store name, business name, category, description, link, logo, primary color, hero heading, hero subtext, brand story, WhatsApp number, address, Instagram, Facebook, and TikTok. A separate card edits operating hours, pickup and delivery, and whether the store is open. The brand story card has a text editor. The store link is checked for uniqueness before save. Saving publishes the store. The banner and hero buttons are not collected. General settings is removed.
- [ ] Public storefront. The guest home uses `GET /public/stores/:slug` for the store name, primary color, hero heading and subtext, and brand story. The brand story is shown when it is set. The home shows featured products and active collections, three collections in a row. A collection opens that collection's products. The shop lists every published product, with pill filters for that store's collections. The product page shows the saved product. The footer shows the saved description, logo, address, operating hours, WhatsApp number, pickup, delivery, and Instagram, Facebook, and TikTok when they are set. A closed store shows "This store is closed." and hides ordering. Cart and checkout are still open when the store is open.
- [x] Shopping cart. Product cards show Add to cart on hover. A product with no variant or customization is added immediately. A product with variants or customization options asks for those first. The cart is kept in the browser for that store. The cart is the slide-out panel. There is no cart page.
- [x] Checkout. Checkout collects name, phone, and delivery address, then calls `POST /public/orders`. The confirmation shows the order number and total from that response. The order appears on the seller's orders screen.
- [x] Order management. The orders screen loads and updates the seller's orders. Point of sale at `/admin/pos` adds a cash pickup or delivery order. It looks up one customer by phone and is not behind Pro.
- [x] Subscription screens. Subscriptions & billing shows the Free, Pro, and Enterprise pricing cards. Free and Pro select that plan through `POST /subscriptions/me`. Pro shows a notice that payment is not configured, so Pro is free until then. Enterprise opens WhatsApp to 03259854427 and does not change the plan.

## Phase 4 — Testing
- [x] Authentication, order, collection, and image upload tests.
- [ ] Frontend tests.
- [x] Tenant isolation for orders, collections, and products.
- [ ] Complete customer journey.
- [ ] Subscription flow.
- [ ] Responsive testing.

## Phase 5 — Submission
- [ ] Production deployment.
- [ ] Environment configuration.
- [ ] README completed.
- [ ] GitHub repository ready.
- [ ] Loom walkthrough recorded.
- [ ] Submission links verified.

## Known Issues

- `docs/01-PROJECT-OVREVIEW.md` says "Up to 10 products". `docs/08-MONETIZATION.md` says "Maximum 10 published products".
- Pro in the monetization doc includes analytics, customer management, CSV export, and branding removal. `docs/03-FUNCTIONAL-SCOPE.md` marks CSV export, customer history, and extra customization as P1. Sales analytics opens on an active Pro or Enterprise subscription.
- The API spec does not define the error body or deletion behavior. Seller order list pagination, order status values, and seller `paymentStatus` (`paid` or `unpaid`) are defined. Image upload is `POST /uploads`. Cloudinary credentials are not set, so the API stores the file itself.
- A retried checkout must not create a duplicate order, and no idempotency contract is specified yet.
- The admin dashboard needs today's order count, revenue, pending orders, completed orders, average order value, recent orders, best-selling products, and store open/closed. The API has no summary endpoint. The dashboard badge still shows published or unpublished. Store customization stores `isOpen` separately from `isPublished`. Sales analytics is `GET /analytics`.
- The Products screen saves products to the seller's store. Its collection list comes from the store's collections. Images upload through `POST /uploads`, and the first image is featured. The customization form uses the group and choice fields, and those rows are written when the product is saved. The featured flag is saved with the product. Preparation time is still only on that screen.
- Product, ProductVariant, and ProductImage are in the database. A product stores a base price. Variants are optional, and a variant price replaces the base price. A product image row stores one URL, and the lowest position is the featured image. A product stores one optional `collectionId`. A many-to-many ProductCollection is not created yet. The admin panel does not require sign-in to open a screen. Product routes require the seller token. Collection routes require the seller token and use that user's store. A collection stores one image URL.
- The collections screen saves collections to the store. A collection's product count comes from the saved products. Sample products are not seeded.
- The admin dashboard and orders screen call the orders API. There is still no summary endpoint, so today's figures use the latest 100 orders. The orders table lists today's orders. Search narrows that list. Status and import/export sit on the right. The list response has no line items, so those are loaded per order.
- The seller sidebar lists Storefront branding, Sales analytics, Customers, Riders management, and CSV import & export. On the Free plan those five show a Pro tag. Sales analytics is built. Customers lists people saved from checkout. Each row shows a count, starting at 1 for the first customer added, and the rows run in that order. Search sits on the left and Add on the right. The list is 10 rows a page. The row menu edits the name, WhatsApp number, and address through `PATCH /customers/:id`. Riders uses the same header, count, and page size. The row menu edits the name, phone, and status. Storefront branding and CSV import & export are not built. The sidebar also lists Subscriptions & billing, Settings, and View store. The bottom of the sidebar shows an upcoming-features card, then the store logo and the active plan. The card opens a Pro list: WhatsApp, WhatsApp marketing, custom domains, and promotions. Those items are not built. View store opens that seller's guest store at `/:slug` in a new tab. Store customization edits the saved store, including the WhatsApp number, address, operating hours, pickup and delivery, social links, the open/closed toggle, and the brand story. The cards start closed. Settings lists store customization only. Each guest order saves a customer for that store, unique by WhatsApp number, including on Free. `GET /customers` and `POST /customers` return 403 unless the plan is Pro or Enterprise. `GET /riders` and `POST /riders` do the same. `GET /customers/by-phone` looks up one customer for Point of sale and is not limited to Pro. A full per-customer order history and CSV export remain P1. Sales analytics, Customers, and Riders open only when the subscription is active on Pro or Enterprise. A Free seller sees the upgrade prompt, and `GET /analytics` returns 403. The Pro tag shows while the plan is Free. Choosing Pro assigns Pro without a charge until payment is configured. CSV import is listed in the sidebar and is not in the monetization doc. WhatsApp messaging stays out of scope. The stored number is a contact number only.
- The guest home calls `GET /public/stores/:slug` for the name, primary color, hero heading and subtext, and brand story. The store stays blank until that color is known, so the default blue theme is not shown first. A later visit in the same tab uses the saved store immediately. The brand story section is shown when the seller has written one. It calls `GET /public/stores/:slug/products` and `GET /public/stores/:slug/collections`. The home product section shows only products with `featured` set. Collections are shown three in a row, and each one opens `/:slug/collections/:collectionSlug` with that collection's products. The shop page filters those products with collection pills. The product page calls `GET /public/products/:id`. The footer shows the saved description, logo, address, operating hours, WhatsApp number, pickup, delivery, and social links when they are set. When `isOpen` is false, the store shows "This store is closed." and Add to cart and checkout are hidden. Checkout calls `POST /public/orders`. The confirmation shows the returned order number and total. A repeated request can still create another order.
- Onboarding asks for a business category and a business name as well as the store name. The category control is a dropdown and currently lists only Restaurants. Store requires `businessName` and `category`. `POST /auth/register` accepts name, email, and password, and it creates the account only after `POST /auth/email-code/verify` has succeeded and the code has not expired. The password is hashed. `emailVerifiedAt` is set. The verification code is stored as a hash for 10 minutes. A second code within 30 seconds is 429, and the code step waits 30 seconds before Resend can be used. The onboarding screen registers the account when the password is confirmed, then creates the store on the last step. The access token lasts 15 days. An expired token clears the session and opens the login screen. Log out does the same without waiting for the token to expire. The slug check rejects an empty link and the reserved paths `admin`, `api`, and `assets`. Store customization checks `GET /stores/slug-availability` before saving a new link. Onboarding still cannot tell whether another store already uses the slug until create returns 409. The screen shows `shopfront.app/store/:slug`. The public app still opens a store at `/:slug`. The public store route still has no documented body.

## Technical Decisions

- Seller onboarding registers the account after the password is confirmed and creates the unpublished store, with the Free plan, on the last step. `POST /stores` accepts the onboarding fields. Saving store customization publishes the store and stores the hero heading, subtext, and up to two buttons. The banner is not collected.

## Blockers
Record unresolved problems.

## Last Updated
2026-12-14 — The seed fills an empty store footer with a mock address, hours, WhatsApp number, pickup, delivery, and social links.

2026-12-14 — Saved store settings are shown in the guest footer.

2026-12-14 — The guest store shows the logo, description, address, hours, WhatsApp number, pickup, delivery, and social links saved in settings.

2026-12-14 — Customers and riders are listed by their count, so the ID column runs 1, 2, 3.

2026-12-14 — The ID column on Customers and Riders is a count. 1 is the first record added. The stored id is not shown.

2026-12-14 — Customers and riders show an id, 10 rows a page, and a row menu. The menu edits a customer's name, WhatsApp number, and address, or a rider's name, phone, and status.

2026-12-14 — The seed adds five sample customers and four sample riders to each existing store. Products are still not seeded.

2026-12-14 — Order numbers are shown as `ord#00001`. The row menu includes the next status as well as view order and assign rider.

2026-12-14 — The orders table shows the order number and the customer name with the phone underneath. The next status is on the row. The row menu views the order or assigns a rider.

2026-12-14 — Order status is new, preparing, ready to pick, ready to deliver, or delivered. Accept, reject, and cancel are gone. The Orders menu shows how many orders are still new.

2026-12-14 — Point of sale at `/admin/pos` adds a cash pickup or delivery order from the seller's collections. `GET /customers/by-phone` looks up one customer and is not limited to Pro. A pickup order can save `customerAddress` on the customer while the order address stays empty.

2026-12-14 — Customers and riders can be added from the seller screens. Search sits on the left and Add on the right. Store customization cards start closed. The orders table lists today's orders, with search on the left and status plus import/export on the right. The guest store waits for the saved primary color instead of flashing the default blue. Seller collection requests send the access token. Log out in the seller dashboard clears the stored access token and opens the login screen. Favicon, admin panel name, and admin panel logo are Pro. The Free plan cannot change them, and the guest store does not use the favicon. Checkout saves the customer name, WhatsApp number, and address, unique by WhatsApp number for that store. The Pro customers screen lists them.
