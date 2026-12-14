
# Monetization Strategy

## 1. Business Model
Freemium SaaS subscription.

## 2. Plans

### Free
Price: Rs 0/month.

- One storefront.
- Maximum 10 published products.
- Basic order management.
- Shopfront branding.

### Pro
Price: Rs 999/month.

- Unlimited published products.
- Custom storefront branding.
- Sales analytics.
- Customer management.
- CSV order export.
- Remove Shopfront branding.

### Enterprise
Price: Custom.

Enterprise is the custom plan. It includes the Pro features. Sales analytics, Customers, and Riders in the seller sidebar open when the store's subscription is active on Pro or Enterprise.

## 3. Paywall Placement

Trigger upgrade prompt when:
- Seller attempts to publish product 11.
- Seller accesses a Pro-only feature.
- Seller attempts to remove platform branding.

## 4. Subscription Rules

- Every store has an active plan.
- Free plan is assigned by default.
- Plan limits are enforced on backend.
- Frontend displays current usage.
- Pro access requires a verified active subscription.

## 5. Payment Handling

Use a supported payment provider where possible.

For assignment demonstration, test mode is acceptable.

Never activate a paid subscription solely because
the frontend reports payment success.

Until a payment provider is configured, choosing Pro
on the billing screen assigns that store's subscription
to Pro. The seller is not charged. Enterprise is not a
plan. Its button opens WhatsApp.

## 6. Upgrade Experience

Show:
- Current plan.
- Pro benefits.
- Pricing.
- Checkout action.
- Subscription status.
