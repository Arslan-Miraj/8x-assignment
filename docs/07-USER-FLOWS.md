
# User Flows

## Flow 1: Seller Onboarding

1. Seller opens Get Started.
2. Creates an account, one field at a time: name, email, the 6-digit code emailed to that address, password, then confirm password. All five are required. The password is at least 8 characters and the confirmation must match.
3. Adds business information: category, business name, then description. Category and business name are required. Description is optional.
4. Sets brand identity: store name, logo, then primary color. Store name is required. Logo and primary color are optional.
5. Chooses a store slug. The slug is suggested from the store name and can be edited. The screen shows the public URL, an example such as shopfront.app/store/urban-fashion, and whether that slug can be used.
6. Can skip description, logo, and primary color. A back arrow returns to the previous field.
7. Completes onboarding and arrives at the dashboard.

## Flow 2: Seller Login

1. Seller opens Log in.
2. Enters the account email, then the password.
3. A match opens the dashboard. An unknown email or a wrong password stays on the password step.
4. Log out clears the stored access token and opens the login screen.

## Flow 3: Forgot Password

1. Seller opens Forgot password from the login screen.
2. Enters the account email.
3. Receives a 6-digit code by email. Resend waits 30 seconds.
4. Enters the code.
5. Enters a new password of at least 8 characters, then confirms it.
6. The confirmation must match. The new password replaces the old one, and the dashboard opens.

## Flow 4: Product Creation

1. Opens Products.
2. Clicks Add Product.
3. Enters product information.
4. Uploads images.
5. Adds sizes and colors if applicable.
6. Saves product.
7. Product appears in catalogue.

## Flow 5: Publishing Store

1. Seller opens Store Settings.
2. Reviews storefront.
3. Publishes store.
4. Receives public URL.
5. Shares URL with customers.

## Flow 6: Customer Shopping

1. Customer opens store URL. The footer shows the saved description, logo, address, hours, WhatsApp number, pickup, delivery, and social links when those settings are set.
2. Browses products.
3. Opens product details.
4. Selects variant.
5. Adds product to cart.
6. Reviews cart.
7. Proceeds to checkout.

## Flow 7: Customer Checkout

1. Enters name.
2. Enters phone number.
3. Enters delivery address.
4. Selects Cash on Delivery.
5. Reviews order.
6. Places order.
7. Receives confirmation and order number.

## Flow 8: Seller Order Management

1. Seller opens Orders.
2. Filters by status and views incoming orders. Each row shows the order number, such as `ord#00001`, and the customer name with the phone underneath.
3. Opens the row menu to view the order, including the customer, delivery address, payment method, and payment status, or to assign a rider.
4. Moves a new order to preparing from that menu.
5. Marks it ready to pick or ready to deliver.
6. Marks it delivered.
7. The Orders menu shows how many orders are still new.
8. Prints the order receipt.

## Flow 9: Subscription Upgrade

1. Seller reaches free product limit.
2. Upgrade prompt appears.
3. Seller views Pro benefits.
4. Selects Pro plan.
5. The billing screen says payment still needs to be configured.
6. Pro is active without a charge until payment is configured.
7. Custom opens WhatsApp to 03259854427 and does not change the plan.

## Flow 10: Seller point of sale

1. Seller opens Point of sale. This screen is part of order management and is not behind Pro.
2. Seller picks a collection and adds a published, available product. A product with no variant or required choices is added at once. A product that needs a variant or choices asks for those first.
3. Seller enters a phone number. A match fills the name and address, and those fields stay editable. No match asks for a name and address.
4. Seller chooses pickup or delivery. Payment is cash.
5. Delivery sends the address as the order's delivery address. Pickup leaves the order address empty and saves the address on the customer.
6. The order appears on Orders. The customer appears on Customers when that plan includes the customer list.

## Flow 11: Seller customers and riders

1. On Pro or Enterprise, the seller opens Customers or Riders.
2. Each row shows a count, and the rows run in that order. 1 is the first record added. The list is 10 rows a page.
3. The row menu edits a customer name, WhatsApp number, and address.
4. The row menu edits a rider name, phone, and status.
