
# API Specification

## 1. API Conventions

Base URL: /api/v1

Format: JSON.

Authentication: Bearer JWT.

Use standard HTTP status codes.

## 2. Authentication

POST /auth/register
POST /auth/login
GET  /auth/me
POST /auth/email-code
POST /auth/email-code/verify
POST /auth/password-code
POST /auth/password

`POST /auth/email-code` body is `{ "email": string }`. The server emails a 6-digit code to that address. The response is 204, and the code is not included. A second code for the same email within 30 seconds is 429. The code expires after 10 minutes. Delivery uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `MAIL_FROM`. When `SMTP_HOST`, `MAIL_FROM`, `SMTP_USER`, or `SMTP_PASS` is missing, the response is 503.

`POST /auth/email-code/verify` body is `{ "email": string, "code": string }`. `code` is 6 digits. A match is 204 and that code cannot be used again. A wrong code is 400. Five wrong attempts, an expired code, or a missing code is 400. The code is stored only as a hash. A match stays valid until the original 10-minute expiry.

`POST /auth/register` body is `{ "name": string, "email": string, "password": string }`. `password` is at least 8 characters. The email must already have a successful verification that has not expired. Otherwise the response is 400. A duplicate email is 409. Success is 201 and returns the same session as login. The password is stored only as a hash, and `emailVerifiedAt` is set.

`POST /auth/login` body is `{ "email": string, "password": string }`. A match is 200 and returns `{ "accessToken": string, "expiresIn": number, "user": { "id", "name", "email", "createdAt", "updatedAt" } }`. An unknown email or a wrong password is 401. The response does not include the password hash. The access token lasts 15 days. A later request that sends an expired token is 401, and the seller app opens the login screen.

`POST /auth/password-code` body is `{ "email": string }`. The email must already belong to an account. Otherwise the response is 400 and no message is sent. A match emails a 6-digit password code. The response is 204, and the code is not included. A second code for the same email within 30 seconds is 429. The code expires after 10 minutes. The code is stored only as a hash. Delivery uses the same mail settings as `POST /auth/email-code`, and a missing mail setting is 503.

`POST /auth/email-code/verify` also accepts that password code. A match stays valid until the original 10-minute expiry.

`POST /auth/password` body is `{ "email": string, "password": string }`. `password` is at least 8 characters. The email must belong to an account and already have a successful verification that has not expired. Otherwise the response is 400. Success is 200 and returns the same session as login. The new password is stored only as a hash, and that verification cannot be used again.

## 3. Stores

POST  /stores
GET   /stores/me
PATCH /stores/me
GET   /stores/slug-availability
GET   /public/stores/:slug

`POST /stores` and `GET /stores/me` require a Bearer JWT. The store belongs to that user. The client does not send a user id.

`POST /stores` body is `{ "name": string, "businessName": string, "category": string, "description"?: string, "logoUrl"?: string, "primaryColor"?: string, "slug": string }`. `name`, `businessName`, and `category` are required. `description` is at most 2000 characters. `logoUrl`, when sent, is one `http` or `https` URL. `primaryColor`, when sent, is a `#` followed by 6 hex digits. `slug` is lowercase, at most 60 characters, and uses letters, numbers, and single hyphens. `admin`, `api`, and `assets` are reserved. A new store is unpublished. Success is 201 and returns `id`, `name`, `businessName`, `category`, `description`, `slug`, `logoUrl`, `primaryColor`, `bannerUrl`, `heroHeading`, `heroSubtext`, `brandStory`, `whatsappNumber`, `address`, `operatingHours`, `pickupAvailable`, `deliveryAvailable`, `instagramUrl`, `facebookUrl`, `tiktokUrl`, `isOpen`, `isPublished`, `createdAt`, and `updatedAt`. A new store has an empty WhatsApp number, address, and operating hours, pickup and delivery are false, the social links are null, `isOpen` is true, and the brand story is empty.

A seller who already has a store receives 409. A slug another store already uses is 409. The server also creates that store's subscription on the seeded Free plan, with status `active`. `currentPeriodStart` is the creation time and `currentPeriodEnd` is one month later. What those dates mean for a free plan is still open; this is the value stored until that decision changes.

`GET /stores/me` returns the same store. A seller with no store receives 404.

`PATCH /stores/me` requires a Bearer JWT and updates that user's store. The body is `{ "name": string, "businessName": string, "category": string, "description": string, "logoUrl": string | null, "faviconUrl": string | null, "adminName": string, "adminLogoUrl": string | null, "primaryColor": string | null, "slug": string, "heroHeading": string, "heroSubtext": string, "brandStory": string, "whatsappNumber": string, "address": string, "operatingHours": string, "pickupAvailable": boolean, "deliveryAvailable": boolean, "instagramUrl": string, "facebookUrl": string, "tiktokUrl": string, "isOpen": boolean }`. `faviconUrl` and `adminLogoUrl` are `http` or `https` URLs, or null. `adminName` is at most 80 characters. Favicon, admin panel name, and admin panel logo are saved only when the subscription is active on Pro or Enterprise. Changing any of them on another plan is 403. Sending the stored values unchanged is allowed. The name limits match create. `logoUrl` and `primaryColor` may be `null` to clear them. `description`, `heroHeading`, `heroSubtext`, `brandStory`, `whatsappNumber`, `address`, and `operatingHours` may be empty. `brandStory` is at most 4000 characters. `whatsappNumber`, when set, is a contact number of up to 20 characters using digits, spaces, and hyphens, with an optional leading `+`. `address` is at most 300 characters. `operatingHours` is at most 240 characters. `whatsappNumber` is stored only. The API does not send WhatsApp messages. Each social link may be empty, which stores null, or one `http` or `https` URL. `isOpen` false keeps the published store visible and blocks ordering. Success is 200 and returns the same store as `GET /stores/me`, and the store is published. A seller with no store receives 404. A slug another store already uses is 409. The seller's current slug remains available.

`GET /stores/slug-availability?slug=` requires a Bearer JWT. `slug` uses the same rules as create. The response is `{ "available": boolean }`. The seller's current slug is available. A slug used by another store is not. A seller with no store receives 404.

`GET /public/stores/:slug` is public. A published store returns `name`, `slug`, `description`, `logoUrl`, `faviconUrl`, `primaryColor`, `heroHeading`, `heroSubtext`, `brandStory`, `whatsappNumber`, `address`, `operatingHours`, `pickupAvailable`, `deliveryAvailable`, `instagramUrl`, `facebookUrl`, `tiktokUrl`, and `isOpen`. `faviconUrl` is returned when the subscription is active on Pro or Enterprise. Otherwise it is null. An unpublished store, or an unknown slug, is 404. A closed store still returns. Guests can browse it, and they cannot add products or check out.

## 4. Products

POST   /products
GET    /products
GET    /products/:id
PATCH  /products/:id
DELETE /products/:id

GET /public/stores/:slug/products
GET /public/products/:id

Seller product routes require a Bearer JWT. The store is taken from that user. A seller with no store receives an empty list. A write for a seller with no store is 404. Another store's product is 404.

`POST /products` and `PATCH /products/:id` use the same body: `{ "name": string, "description": string, "collectionId": string, "imageUrls": string[], "isAvailable": boolean, "featured": boolean, "price": string, "variants": array, "groups": array }`. `name` is required, trimmed, and at most 80 characters. The server builds `slug` from the name. `slug` is unique per store. A duplicate name is 409. `description` may be empty and is at most 500 characters. `collectionId` must be a collection in the same store. Otherwise the response is 400. `imageUrls` lists `http` or `https` addresses. The first image is featured. `price` is the base price, such as `850` or `850.50`. `variants` may be empty. Each variant is `{ "name", "price", "isAvailable", "sortOrder" }`. A variant `price` is the full selling price and replaces the base price. `groups` may be empty. Each group is `{ "name", "selectionType", "isRequired", "minSelections", "maxSelections", "sortOrder", "isActive", "choices" }`. `selectionType` is `SINGLE` or `MULTIPLE`. Each choice is `{ "name", "priceAdjustment", "isAvailable", "sortOrder" }`. `priceAdjustment` is an extra charge, and `0` means none. `featured` defaults to false. The guest home shows only featured products. Saving publishes the product. When the store's plan has a published-product limit, one more than that limit is 409. Create and update return the saved product. `DELETE /products/:id` is 204.

`GET /products` uses `page` and `pageSize` with the same defaults as collections. Each item includes `id`, `name`, `slug`, `description`, `collectionId`, `price`, `isPublished`, `isAvailable`, `featured`, `sortOrder`, `imageUrls`, `variants`, `groups`, `createdAt`, and `updatedAt`. `price` is the base price. Money is a decimal string.

`GET /public/stores/:slug/products` is public. An unpublished store, or an unknown slug, is 404. The response is `{ "items": array }` of that store's published products, ordered by `sortOrder`, then name. Each item includes `id`, `name`, `description`, `collectionId`, `imageUrl`, `price`, `isAvailable`, `featured`, `storeSlug`, `variants`, and active `groups`. `imageUrl` is the featured image, or null. `price` is the product base price. A variant price replaces that base price. `featured` marks a product for the guest home. Unpublished products are omitted.

`GET /public/products/:id` is public and returns one published product in that same shape. An unpublished product, a product from an unpublished store, or an unknown id is 404.

## 5. Collections

POST   /collections
GET    /collections
PATCH  /collections/:id
DELETE /collections/:id

Seller collection routes require a Bearer JWT. The store belongs to that user. The client does not send a store id. A seller with no store receives an empty list. A write for a seller with no store is 404. A collection that belongs to another store is 404.

`GET /collections` query parameters:

- `page`, optional. Defaults to 1.
- `pageSize`, optional. Defaults to 20. Maximum 100.

`GET /collections` returns `{ items, page, pageSize, total }`, ordered by `sortOrder`, then name. Each item includes `id`, `name`, `slug`, `description`, `imageUrl`, `parentId`, `sortOrder`, `isActive`, `createdAt`, and `updatedAt`.

`POST /collections` body is `{ "name": string, "parentId"?: string, "imageUrl"?: string }`. `name` is required, trimmed, and at most 40 characters. The server builds `slug` from the name. `slug` is unique per store. A duplicate slug is a conflict. `parentId`, when sent, must be a collection in the same store. `imageUrl`, when sent, is one `http` or `https` URL. A collection has one image. A new collection is active, with `sortOrder` 0, and no description.

`PATCH /collections/:id` body is `{ "name"?: string, "parentId"?: string | null, "imageUrl"?: string | null }` with at least one field. Renaming rebuilds `slug`. `imageUrl` set to `null` removes the image. A collection cannot be its own parent or create a circular hierarchy. That change is a conflict.

`DELETE /collections/:id` returns 204. Deleting a collection that still has child collections is a conflict. Deleting a collection clears that collection from its products.

`GET /public/stores/:slug/collections` is public. An unpublished store, or an unknown slug, is 404. The response is `{ "items": array }` of that store's active collections, with the same item fields as `GET /collections`.

## 6. Orders

POST  /orders
POST  /public/orders
GET   /orders
GET   /customers
POST  /customers
PATCH /customers/:id
GET   /customers/by-phone
GET   /orders/:id
PATCH /orders/:id/status
GET   /orders/available-riders
PATCH /orders/:id/rider

Seller order routes require a Bearer JWT. The store is taken from that user. A seller with no store receives an empty list. Another store's order is not found.

`GET /orders` query parameters:

- `status`, optional. One of `new`, `preparing`, `ready_to_pick`, `ready_to_deliver`, `delivered`.
- `page`, optional. Defaults to 1.
- `pageSize`, optional. Defaults to 20. Maximum 100.

`GET /orders` returns `{ items, page, pageSize, total }`. Each item includes `id`, `orderNumber`, `storeName`, `customerName`, `customerPhone`, `deliveryAddress`, `subtotal`, `total`, `paymentMethod`, `paymentStatus`, `status`, `createdAt`, and `updatedAt`. Money is a decimal string. `GET /orders/:id` returns the same order plus `items`: `id`, `productId`, `productName`, `variantDescription`, `unitPrice`, `quantity`, `subtotal`.

`PATCH /orders/:id/status` body is `{ "status": "<next status>" }`. Allowed changes:

- `new` → `preparing`
- `preparing` → `ready_to_pick` or `ready_to_deliver`
- `ready_to_pick` → `delivered`
- `ready_to_deliver` → `delivered`

`delivered` cannot change. Any other change is a conflict. There is no accept, reject, or cancel step.

`GET /orders/available-riders` and `PATCH /orders/:id/rider` require a Bearer JWT. The store belongs to that user. The subscription must be `active` on Pro or Enterprise. Any other plan is 403. A seller with no store receives 404. Available riders are that store's active riders whose availability is `available` or `busy`. `PATCH /orders/:id/rider` body is `{ "riderId": string | null }`. `null` clears the rider. A rider from another store is 404. A pickup order is 409. A delivered order is 409. An inactive rider is 409.

`POST /public/orders` is public. The body is `{ "slug": string, "customerName": string, "customerPhone": string, "deliveryAddress": string, "items": array }`. `customerName` is required and at most 80 characters. `customerPhone` is at most 20 characters and uses digits, spaces, `+`, parentheses, and hyphens. `deliveryAddress` is required and at most 300 characters. `items` has 1 to 30 rows. Each row is `{ "productId": string, "variantId": string | null, "choiceIds": string[], "quantity": number }`. `quantity` is a whole number from 1 to 99. The client does not send prices. The server loads the published store and its published products, checks variants and choices, snapshots the name and price, and creates the order and its items together. The new order status is `new`. `paymentMethod` is `Cash on Delivery`. `paymentStatus` is `unpaid`. The order also saves a customer for that store. Customers are unique by WhatsApp number: the digits of `customerPhone`, with a leading 0 rewritten as country code 92. The same number updates that customer's name, WhatsApp number, and address. A different store keeps its own customer.

`POST /orders` requires a Bearer JWT. The store belongs to that user. A seller with no store receives 404. The body is the public order body without `slug`, plus `orderType`, `paymentStatus`, and optional `customerAddress`. `orderType` is `delivery` or `pickup`. `paymentStatus` is `paid` or `unpaid`. `paid` stores `paymentMethod` as `Cash`. `unpaid` stores `Cash on Delivery`. `deliveryAddress` may be empty. A delivery order requires it. A pickup order rejects a delivery address. `customerAddress` is at most 300 characters. The order stores `deliveryAddress` only. When that address is empty, the customer record uses `customerAddress`. The client does not send prices. The server prices published products from that store. The new order status is `new`. Success is 201 and returns the same order shape as `GET /orders/:id`. This route is part of order management and is not limited to Pro.

`GET /customers/by-phone` requires a Bearer JWT. The query is `phone`. The store belongs to that user. The phone uses the same WhatsApp key as checkout. A match is 200 and returns `{ "id", "name", "whatsappNumber", "address" }`. No match is 404. A phone with no digits is 400. A seller with no store receives 404. This lookup is not limited to Pro. It does not return another store's customer.

`GET /customers` requires a Bearer JWT. The store belongs to that user. A seller with no store receives 404. The list is included in Pro and Enterprise. Any other plan is 403. Success is 200 and returns `{ "items": array }`. Each item is `{ "id", "name", "whatsappNumber", "address", "orderCount", "createdAt" }`, newest update first. The customers screen uses `createdAt` to show a count in the ID column and lists the rows in that order: 1 is the first customer created for that store. The stored `id` is not shown. `orderCount` is how many of that store's orders use the same WhatsApp number. `POST /customers` requires the same Bearer JWT and the same Pro or Enterprise plan. The body is `{ "name": string, "whatsappNumber": string, "address": string }`. `name` is required and at most 80 characters. `whatsappNumber` is at most 20 characters and uses digits, spaces, `+`, parentheses, and hyphens. `address` is required and at most 300 characters. The number is stored with the same phone key as checkout. A duplicate number for this store is 409. A seller with no store receives 404. Any other plan is 403. Success is 201 and returns the same item, with `orderCount` 0. `PATCH /customers/:id` requires the same Bearer JWT and the same Pro or Enterprise plan. The body is `{ "name", "whatsappNumber", "address" }` with the same limits as create. A customer from another store is 404. A duplicate WhatsApp number for this store is 409. Success is 200 and returns the same item, including the current `orderCount`. An unpublished store, or an unknown slug, is 404. A closed store is 409. A missing product, a product from another store, an unavailable product, a bad variant, or a choice that breaks that product's rules is 400. Success is 201 and returns the same order shape as `GET /orders/:id`. A second request can still create a second order. An idempotency contract is not defined yet.

`paymentMethod` and `paymentStatus` are returned as stored. Checkout collects cash on delivery only, so a guest order is `unpaid`. A seller order sets `paymentStatus` to `paid` or `unpaid`.

The seller can print the open order from the dashboard. Printing does not call the API.

## 7. Riders

GET   /riders
POST  /riders
PATCH /riders/:id

Seller rider routes require a Bearer JWT. The store belongs to that user. A seller with no store receives 404. The routes are included in Pro and Enterprise. Any other plan is 403.

`GET /riders` returns `{ "items": array }`, newest first. Each item includes `id`, `name`, `phone`, `profileImageUrl`, `availability` (`available`, `busy`, or `inactive`), `accountStatus` (`active` or `inactive`), `createdAt`, and `updatedAt`. The riders screen uses `createdAt` to show a count in the ID column and lists the rows in that order: 1 is the first rider created for that store. The stored `id` is not shown.

`POST /riders` body is `{ "name": string, "phone": string, "profileImageUrl"?: string | null }`. `name` is required and at most 80 characters. `phone` is required, at most 20 characters, and uses digits, spaces, `+`, parentheses, and hyphens. The phone is unique per store. A duplicate is 409. A new rider is `available` and `active`. Success is 201 and returns the rider.

`PATCH /riders/:id` sends at least one of `name`, `phone`, `profileImageUrl`, `availability`, and `accountStatus`. A rider from another store is 404. Setting `availability` to `available` while that rider still has an order that is not delivered is 409.

## 8. Subscriptions

GET  /subscriptions/me
POST /subscriptions/me
GET  /subscriptions/plans
POST /subscriptions/checkout

`GET /subscriptions/me` requires a Bearer JWT. The store belongs to that user. A seller with no store receives 404. A store with no subscription receives 404. Success is 200 and returns `{ "planName": string, "status": string, "productLimit": number | null }`. `productLimit` null means no published-product limit.

`POST /subscriptions/me` requires a Bearer JWT and `{ "planName": "Free" | "Pro" }`. The store belongs to that user. Any other plan name is 400. A seller with no store receives 404. A store with no subscription receives 404. Success is 200 and returns the same shape as `GET /subscriptions/me`. The subscription stays `active`, and the current period restarts for one month. Pro has no product limit. Choosing Pro does not charge the seller. Payment is not configured. `GET /subscriptions/plans` and `POST /subscriptions/checkout` are not implemented. A client payment-success flag does not change the plan.

## 9. Sales analytics

`GET /analytics` requires a Bearer JWT. The store belongs to that user. A seller with no store receives 404. The client does not send a store id. The store's subscription must be `active` on `Pro` or `Enterprise`. Enterprise is the custom plan. Any other plan, including Free, receives 403.

Query parameters:

- `preset`: `today`, `7d`, `30d`, `90d`, or `custom`. Default `7d`.
- `bucket`: `day`, `week`, or `month`. Default `day`.
- `from` and `to`: `YYYY-MM-DD`, required when `preset` is `custom`. The end date is inclusive. A reversed range or a range longer than 366 days is 400.

Days are UTC dates. The store has no timezone field, so weekday and hour buckets use UTC. Each preset is compared with the immediately previous span of the same length.

Revenue, average order value, product units, product revenue, and collection revenue use every order in the period. Total orders counts every order in the period. Delivered orders count status `delivered`. A product image and collection come from the current product in this store. A missing product has no image and is grouped as `No collection`. Best sellers are the top 20 by revenue.

Customer counts use the digits of `customerPhone` when there are at least 7. Orders are not customer accounts. A number is new when it does not appear on an earlier order for this store, and returning when it does. Repeat purchase rate is the share of those numbers with two or more orders in the current period. When no order in the period has a usable phone, `customers` is `{ "identifiable": false }`.

Money fields are decimal strings. `changePercent` is a number, or null when the previous value is 0 and the current value is not. Success is 200.

## 10. API Standards

- Validate request bodies.
- Validate query parameters.
- Use DTOs.
- Return consistent error responses.
- Apply pagination to collections.
- Enforce authentication on seller endpoints.
- Enforce store ownership.
- Never expose password hashes.
- Public endpoints must expose only published products.

## 11. Images

POST /uploads

Admin authentication is off for now, matching collections. The upload does not accept a store id.

`POST /uploads` is `multipart/form-data` with one field, `file`. The file must be a JPEG, PNG, WEBP, or GIF, and at most 5 MB. Anything else is a bad request.

The response is `201` `{ "imageUrl": string }`. When the Cloudinary variables are set, `imageUrl` is the Cloudinary URL. Until then, `imageUrl` points at the stored file on this API.

A collection stores that URL in its single `imageUrl`. A product can store several images. The first image is featured.

## 12. Documentation
Use Swagger for API documentation.

Keep endpoint contracts synchronized with frontend API integration.
