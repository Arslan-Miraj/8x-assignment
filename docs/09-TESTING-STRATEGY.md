
# Testing Strategy

## 1. Authentication
- Successful registration.
- Duplicate email rejection.
- Invalid login rejection.
- Protected endpoint access.
- Invalid token rejection.

## 2. Store Management
- Store creation.
- Duplicate slug rejection.
- Store publishing.
- Unpublished storefront access.
- Cross-store access prevention.

## 3. Products
- Create and update products.
- Delete products.
- Product image validation.
- Variant selection.
- Free plan product limit.
- Unpublished product visibility.

## 4. Shopping
- Browse products.
- Add products to cart.
- Update quantity.
- Remove products.
- Select valid variants.
- Handle unavailable products.

## 5. Checkout
- Valid order creation.
- Missing customer details.
- Invalid phone number.
- Invalid quantities.
- Price tampering prevention.
- Cross-store product injection.
- Duplicate submission handling.

## 6. Orders
- Order appears in correct seller dashboard.
- Correct order totals.
- Correct order item snapshots.
- Valid status transitions.
- Cross-store order access prevention.
- Sales analytics reads only the authenticated seller's store.
- A new order can move to preparing, then ready to pick or ready to deliver, then delivered. A skipped step is refused. Every order counts toward revenue.

## 7. Subscription
- Free plan assignment.
- Product limit enforcement.
- Pro feature restrictions. Sales analytics is refused unless the subscription is active on Pro or Enterprise. A Pro seller can add a customer for that store. The same WhatsApp number is rejected. Editing a customer stays on that store. A rider is saved only for the authenticated store.
- Successful test payment.
- Failed payment.
- Subscription status verification.

## 8. UI Testing
- Responsive layouts.
- Loading states.
- Empty states.
- Error states.
- Form validation.
- Checkout completion.

## 9. Final Acceptance
A seller must be able to create and publish a store,
add products, receive a customer order and manage it.
