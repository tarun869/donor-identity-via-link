/**
 * Stripe webhook handler.
 * - Reads raw body (required for signature verification)
 * - Verifies signature with STRIPE_WEBHOOK_SECRET
 * - Idempotent on event.id (stored in WebhookEvent table)
 * - Handles: checkout.session.completed, payment_intent.succeeded
 *
 * See docs/WEBHOOKS.md for the full event table.
 */

import type { FastifyInstance, FastifyRequest } from "fastify";
import type Stripe from "stripe";
import { stripe } from "../lib/stripe.js";
import { db } from "../lib/db.js";
import { env } from "../env.js";

export async function webhooksRoutes(fastify: FastifyInstance) {
  fastify.post(
    "/webhooks/stripe",
    {
      config: { rawBody: true },
    },
    async (req: FastifyRequest & { rawBody?: Buffer }, reply) => {
      const sig = req.headers["stripe-signature"];
      if (!sig || typeof sig !== "string") {
        await reply.code(400).send({ error: { code: "NO_SIGNATURE" } });
        return;
      }

      let event: Stripe.Event;
      try {
        const body = req.rawBody ?? Buffer.from(JSON.stringify(req.body));
        event = stripe.webhooks.constructEvent(
          body,
          sig,
          env.STRIPE_WEBHOOK_SECRET
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        fastify.log.warn({ err }, `Stripe webhook signature verification failed: ${message}`);
        await reply.code(400).send({
          error: { code: "INVALID_SIGNATURE", message },
        });
        return;
      }

      // Idempotency check
      const existing = await db.webhookEvent.findUnique({
        where: { stripeEventId: event.id },
      });
      if (existing?.processed) {
        await reply.send({ received: true, duplicate: true });
        return;
      }

      // Store the event
      await db.webhookEvent.upsert({
        where: { stripeEventId: event.id },
        create: {
          stripeEventId: event.id,
          type: event.type,
          payload: JSON.stringify(event),
          processed: false,
        },
        update: {},
      });

      // Process based on type
      try {
        if (event.type === "checkout.session.completed") {
          await handleCheckoutCompleted(
            event.data.object as Stripe.Checkout.Session
          );
        } else if (event.type === "payment_intent.succeeded") {
          await handlePaymentIntentSucceeded(
            event.data.object as Stripe.PaymentIntent
          );
        }

        await db.webhookEvent.update({
          where: { stripeEventId: event.id },
          data: { processed: true, processedAt: new Date() },
        });
      } catch (err) {
        fastify.log.error({ err }, `Error processing webhook ${event.id}`);
        // Don't rethrow — return 200 to prevent Stripe retries for application errors
      }

      await reply.send({ received: true });
    }
  );
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const { approvalId, nonprofitId, donorId } = session.metadata ?? {};
  if (!approvalId) return;

  const approval = await db.approval.findUnique({
    where: { id: approvalId },
  });
  if (!approval || approval.status === "executed") return;

  // Create donation record
  await db.donation.upsert({
    where: { approvalId },
    create: {
      donorId: donorId ?? approval.donorId,
      nonprofitId: nonprofitId ?? "",
      approvalId,
      amount: approval.amount,
      currency: "usd",
      stripePaymentId: session.payment_intent as string | undefined,
    },
    update: {},
  });

  // Mark approval as executed
  await db.approval.update({
    where: { id: approvalId },
    data: {
      status: "executed",
      stripePaymentId: session.payment_intent as string | undefined,
      executedAt: new Date(),
    },
  });

  // Attach Stripe customer ID to donor if available
  if (session.customer && donorId) {
    await db.donor.update({
      where: { id: donorId },
      data: { stripeCustomerId: session.customer as string },
    });
  }
}

async function handlePaymentIntentSucceeded(pi: Stripe.PaymentIntent) {
  // Secondary handler — the checkout.session.completed is primary.
  // This handles direct PaymentIntent flows.
  const { approvalId } = pi.metadata ?? {};
  if (!approvalId) return;

  await db.approval.updateMany({
    where: { id: approvalId, status: { not: "executed" } },
    data: {
      status: "executed",
      stripePaymentId: pi.id,
      executedAt: new Date(),
    },
  });
}
