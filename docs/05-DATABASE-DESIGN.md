
# Database Design

## 1. Database
PostgreSQL with Prisma ORM.

## 2. Entities

### User
- id
- name
- email (unique)
- emailVerifiedAt, optional. Set when the account is created after the email code has been verified
- passwordHash
- createdAt
- updatedAt

### EmailVerification
- email, primary key. One pending verification per address
- codeHash. The code itself is not stored
- salt
- expiresAt. Ten minutes after the code is sent
- sentAt
- attempts, defaults to 0
- verifiedAt, optional. Set when the code matches, until the account is created or the code expires

### Store
- id
- userId
- name
- businessName
- category
- slug (unique)
- description
- logoUrl
- faviconUrl, optional. Shown on the guest store tab only when the subscription is active on Pro or Enterprise
- adminName, defaults to empty. The admin sidebar title. Empty means Shopfront. Used only on Pro or Enterprise
- adminLogoUrl, optional. The admin sidebar logo. Used only on Pro or Enterprise
- bannerUrl. Kept on the store. The customization screen does not collect it
- primaryColor
- heroHeading, defaults to empty
- heroSubtext, defaults to empty
- brandStory, defaults to empty. The guest home shows it under Brand story. At most 4000 characters. Bold, italic, and lists are stored as text marks
- heroButtonLabel, heroButtonUrl, heroButtonLabel2, and heroButtonUrl2. Kept on the store. The customization screen does not collect them
- whatsappNumber. The business contact number. Empty until the seller sets it. The app does not send WhatsApp messages
- address. Empty until the seller sets it
- operatingHours. Free text, empty until the seller sets it
- pickupAvailable, defaults to false
- deliveryAvailable, defaults to false
- instagramUrl, facebookUrl, and tiktokUrl, optional. Empty links are stored as null
- isOpen, defaults to true. A closed published store can be browsed, and guests cannot order
- isPublished. Saving store customization sets this to true
- createdAt
- updatedAt

### Collection
- id
- storeId
- name
- slug, unique with storeId
- description, optional
- imageUrl, optional
- parentId, optional. Another collection in the same store
- sortOrder, defaults to 0
- isActive, defaults to true
- createdAt
- updatedAt

### Product
- id
- storeId
- collectionId, optional. One collection in the same store. Deleting that collection clears it. A many-to-many ProductCollection is not created yet
- name
- slug, unique with storeId
- description, optional
- price, `Decimal(10,2)`. The base price shown on the product card
- isPublished, defaults to false
- isAvailable, defaults to true
- featured, defaults to false. The guest home shows only featured products
- sortOrder, defaults to 0
- createdAt
- updatedAt

### ProductVariant
- id
- productId
- name, such as Regular, Large, or Jumbo
- price, `Decimal(10,2)`. The complete selling price. It replaces the product base price. It is not an extra charge on that price
- isAvailable, defaults to true
- sortOrder, defaults to 0
- createdAt
- updatedAt

A product stores a base price. A product may belong to one collection. A many-to-many ProductCollection is not created yet. Variants are optional. A variant price is the full selling price and replaces the base price.

### ProductImage
- id
- productId
- imageUrl
- position, unique with productId. The lowest position is first, and that image is featured

A collection stores one image in `imageUrl`. A product stores its images here. The product has no image field of its own.

### CustomizationGroup
- id
- productId
- name, such as Add extras or Choose sauce
- selectionType: `SINGLE` or `MULTIPLE`
- isRequired, defaults to false
- minSelections, defaults to 0
- maxSelections, optional
- sortOrder, defaults to 0
- isActive, defaults to true
- createdAt
- updatedAt

### CustomizationChoice
- id
- groupId
- name, such as Extra Cheese
- priceAdjustment, `Decimal(10,2)`. An additional charge on the chosen variant price. `0` means no extra charge
- isAvailable, defaults to true
- sortOrder, defaults to 0
- createdAt
- updatedAt

### Customer
- id
- storeId
- name
- whatsappNumber. The number entered at checkout
- phoneKey. Digits only. A leading 0 is stored as country code 92, so `0325…` and `+92 325…` match
- address
- createdAt
- updatedAt
- Unique on storeId and phoneKey. A later order with the same number updates the name, WhatsApp number, and address

### Order
- id
- storeId
- orderNumber
- customerName
- customerPhone
- deliveryAddress
- subtotal
- total
- paymentMethod
- paymentStatus
- status: `new`, `preparing`, `ready_to_pick`, `ready_to_deliver`, `delivered`
- createdAt
- updatedAt

### OrderItem
- id
- orderId
- productId
- productName
- variantDescription
- unitPrice
- quantity
- subtotal

### Plan
- id
- name, unique
- monthlyPrice, `Decimal(10,2)`
- productLimit, optional. Null means no published-product limit

### Subscription
- id
- storeId, unique. One subscription per store
- planId
- status. Allowed values are not defined yet
- currentPeriodStart and currentPeriodEnd stay required. What those dates mean for the Free plan is not decided. Do not make them optional until that is decided.

## 3. Relationships

- User has one Store.
- Store has many Products.
- A product may belong to one collection in the same store.
- Store has many Collections.
- A collection may have child collections. The parent must belong to the same store.
- A collection cannot be its own parent or sit in a circular hierarchy.
- Product has many Variants. Deleting a product deletes its variants.
- Product has many Images. Deleting a product deletes its images. The first image is featured.
- A variant price is the full selling price and replaces the product base price.
- Product has many customization groups. Deleting a product deletes its groups.
- A customization group has many choices. Deleting a group deletes its choices.
- A choice `priceAdjustment` is an additional charge. It is not the variant's selling price.
- Store has many Orders.
- Store has many Customers. Deleting a store deletes those customers.
- Order has many OrderItems.
- Store has one Subscription. Deleting a store deletes that subscription.
- Subscription belongs to one Plan. Deleting a plan is rejected while a subscription uses it.

## 4. Database Constraints

- Unique user email.
- Unique store slug.
- Unique collection slug per store.
- Unique product slug per store.
- Deleting a store is rejected while it still has products.
- Unique order number per store.
- Unique customer WhatsApp number per store, using phoneKey.
- Deleting a store is rejected while it still has collections.
- Deleting a collection is rejected while it still has child collections.
- Foreign key constraints.
- Index collections by storeId, isActive, and sortOrder.
- Index products by storeId, isPublished, and sortOrder.
- Index products by collectionId.
- Index product variants by productId and sortOrder.
- Index customization groups by productId, isActive, and sortOrder.
- Index customization choices by groupId and sortOrder.
- Unique product image position per product.
- Appropriate indexes on storeId.
- Unique plan name.
- Unique subscription per store.
- Index subscriptions by planId.
- Decimal monetary fields.
- Required ownership relationships.

## 5. Important Rules

- Each product stores a base price. Each variant stores its complete selling price, which replaces the base price. It is not an amount added to the base price.
- A customization choice stores an additional charge in `priceAdjustment`.
- Never rely on current product prices for historical orders.
- Snapshot product names and prices in OrderItem.
- Use database transactions for order creation.
- Verify store ownership before modifications.
- Define deletion behavior explicitly.
- Do not implement stock tracking in MVP.

## 6. Schema Changes
All schema changes must use Prisma migrations.
Do not modify production database schema manually.

The local development database was emptied, then migration `20261213042952_add_onboarding_and_plans` added required `businessName` and `category`. `emailVerifiedAt` is nullable. `Plan` and `Subscription` are in that migration. The redundant `Store_userId_idx` index was dropped. `userId` stays unique.

The Free plan is seeded, not inserted by the migration: name `Free`, monthly price `0`, product limit `10`. Running the seed again updates that same plan. The seed also adds five sample customers and four sample riders to each store that already exists. When a store has no address, WhatsApp number, or Instagram link, the seed fills the footer fields: description, address, hours, WhatsApp number, pickup, delivery, and Instagram, Facebook, and TikTok. Products are not seeded.
