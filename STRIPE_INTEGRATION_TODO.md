# Stripe integration: what's left to do

Checkout now uses Stripe's **embedded form** (`ui_mode: "form"`). Customers pay on the ZNS `/checkout` page instead of being sent to a Stripe-hosted page.

## Values to Replace

No placeholders are left in the code. `mode`, `line_items` and `return_url` already use real values:

**Files:**
- [app/api/checkout/route.js](app/api/checkout/route.js)

| Field | Current Value | Notes |
|-------|--------------|-------|
| mode | `payment` | Correct for one-off purchases. |
| line_items | Built from the cart with `price_data` (prices from `lib/catalog.js`) | No Stripe Price IDs needed. Prices are set in the code, not in the Stripe Dashboard. |
| return_url | `{origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}` | Reused from the old `success_url`. `origin` is `NEXT_PUBLIC_SITE_URL` when set. |

## Configured Parameters

These parameters were configured in Checkout Studio and are set exactly as given.

**Files containing these parameters:**
- [app/api/checkout/route.js](app/api/checkout/route.js) (session parameters)
- [components/CheckoutView.js](components/CheckoutView.js) (appearance)

| Parameter | Value |
|-----------|-------|
| ui_mode | `form` |
| billing_address_collection | `auto` |
| phone_number_collection | `{ enabled: false }` |
| automatic_tax | `{ enabled: false }` |
| submit_type | `auto` |
| integration_identifier | `custom_embedded_web_0001` |
| payment_method_collection | Not set, because it only applies to `subscription` mode. |
| appearance | `stripe` theme, spaced inputs, Studio colours |

### Removed

| Parameter | Previous value | Why |
|-----------|---------------|-----|
| success_url | `{origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}` | Hosted-page only. Replaced by `return_url`. |
| cancel_url | `{origin}/` | Hosted-page only. The embedded form has no cancel step. |

### Kept on purpose

| Parameter | Why |
|-----------|-----|
| shipping_address_collection | Not in the Checkout Studio settings, but the store ships physical goods and needs an address on every order. Removing it would mean orders with nowhere to send them. If you want Studio to control it, turn on shipping address collection there too. |
| shipping_options | Shipping rates come from `lib/site.js`. |
| adaptive_pricing | Shows overseas customers their local currency. If Stripe rejects it for the embedded form, remove this line. |

## Setup

1. In your **new** Stripe account, open [API keys](https://dashboard.stripe.com/apikeys).
2. Locally, copy `.env.example` to `.env.local` and set:
   - `STRIPE_SECRET_KEY` = `sk_test_...` (server only, never commit it or share it)
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` = `pk_test_...`
3. On Vercel: Project → Settings → Environment Variables. Replace `STRIPE_SECRET_KEY` with the new account's key and add `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. Redeploy (the publishable key is baked in at build time).
4. Switch both to the live keys (`sk_live_...`, `pk_live_...`) when you launch.
5. In the new account, check payouts are set up and that AUD is supported.

New dependencies: `@stripe/stripe-js` and `@stripe/react-stripe-js`. The server SDK (`stripe` 23.x) uses API version `2026-09-30.endive`, which supports `ui_mode: "form"`. Stripe.js is loaded from js.stripe.com at runtime, never bundled.

## How it works

1. The cart drawer's **Checkout** button opens `/checkout?country=XX` with the chosen shipping country.
2. [components/CheckoutView.js](components/CheckoutView.js) posts the cart to `/api/checkout`.
3. [app/api/checkout/route.js](app/api/checkout/route.js) prices the cart from the catalog, creates the Checkout Session and returns `{ client_secret }`.
4. The page mounts Stripe's embedded form. On **Pay**, it confirms the payment and Stripe redirects to `/checkout/success`, which clears the cart.

New file: `app/checkout/page.js` and `components/CheckoutView.js`.

## Testing

Use test keys and these cards with any future date and any CVC:

| Scenario | Card |
|----------|------|
| Succeeds | 4242 4242 4242 4242 |
| Needs 3D Secure | 4000 0025 0000 3155 |
| Declined | 4000 0000 0000 9995 |

## Next steps

- Add a webhook for `checkout.session.completed` to record orders and trigger fulfilment, so you don't rely on the customer reaching the success page.
- Register your domain under [Payment method domains](https://dashboard.stripe.com/settings/payment_method_domains) for Apple Pay and Google Pay.
- Real product photos and order tracking are still to do.

## Resources

- https://support.stripe.com
- https://docs.stripe.com/mcp
- https://docs.stripe.com/checkout/form/quickstart
