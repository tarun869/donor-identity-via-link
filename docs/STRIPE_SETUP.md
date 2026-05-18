# Stripe Setup Guide

## Test Mode Only

This prototype uses Stripe **TEST MODE** exclusively. Never use live keys.

## Step 1 — Get API keys

1. Log in at https://dashboard.stripe.com
2. Switch to **Test mode** (toggle in the top-right)
3. Go to **Developers → API keys**
4. Copy the **Secret key** (`sk_test_...`)

## Step 2 — Set up webhook forwarding (local dev)

Install the Stripe CLI if you haven't:
```bash
brew install stripe/stripe-cli/stripe
stripe login
```

In a separate terminal, run:
```bash
stripe listen --forward-to localhost:4242/webhooks/stripe
```

The CLI will print a **webhook signing secret** (`whsec_...`). Copy it.

## Step 3 — Configure `.env`

```env
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_secret_here
```

## How payments work

1. Donor taps **Approve** on an ApprovalCard.
2. The frontend calls `POST /approvals/:id/approve`.
3. The API creates a Stripe **Checkout Session** with `mode: "payment"` and `payment_method_types: ["card", "link"]`.
4. The API returns `sessionUrl`. The frontend redirects to it.
5. Donor completes payment using any [Stripe test card](https://stripe.com/docs/testing#cards).
6. Stripe sends `checkout.session.completed` to `localhost:4242/webhooks/stripe`.
7. The webhook handler verifies the signature, marks the Approval as `executed`, and writes a `Donation` row.

## Test cards

| Card number | Result |
|---|---|
| `4242 4242 4242 4242` | Success |
| `4000 0000 0000 0002` | Decline |
| `4000 0025 0000 3155` | 3DS required |

Use any future expiry and any 3-digit CVC.

## Stripe Link

Stripe Link is enabled by including `"link"` in `payment_method_types`. When a customer has Link enabled on their Stripe account, the Checkout will pre-fill their card — exactly the flow the report describes.

## Webhook events handled

| Event | Handler |
|---|---|
| `checkout.session.completed` | Mark approval executed, write Donation row, attach stripeCustomerId |
| `payment_intent.succeeded` | Secondary handler for direct PaymentIntent flows |
