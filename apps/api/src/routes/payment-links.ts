import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { stripe } from "../lib/stripe.js";
import { db } from "../lib/db.js";

const CreatePaymentLinkSchema = z.object({
  nonprofitId: z.string(),
  donorId: z.string(),
  ruleId: z.string(),
  triggerEventId: z.string(),
  decisionId: z.string(),
  amount: z.number().positive(),
});

export async function paymentLinksRoutes(fastify: FastifyInstance) {
  fastify.post("/payment-links", async (req, reply) => {
    const body = CreatePaymentLinkSchema.safeParse(req.body);
    if (!body.success) {
      await reply.code(400).send({
        error: { code: "VALIDATION_ERROR", message: body.error.message },
      });
      return;
    }

    const nonprofit = await db.nonprofit.findUnique({
      where: { id: body.data.nonprofitId },
    });

    if (!nonprofit) {
      await reply.code(404).send({
        error: { code: "NOT_FOUND", message: "Nonprofit not found" },
      });
      return;
    }

    const price = await stripe.prices.create({
      currency: "usd",
      unit_amount: Math.round(body.data.amount * 100),
      product_data: {
        name: `Donation to ${nonprofit.name}`,
        metadata: {
          nonprofitId: nonprofit.id,
          ein: nonprofit.ein,
        },
      },
    });

    const link = await stripe.paymentLinks.create({
      line_items: [{ price: price.id, quantity: 1 }],
      metadata: {
        donorId: body.data.donorId,
        ruleId: body.data.ruleId,
        triggerEventId: body.data.triggerEventId,
        decisionId: body.data.decisionId,
        nonprofitId: body.data.nonprofitId,
        source: "donor-identity-via-link",
      },
      after_completion: {
        type: "redirect",
        redirect: { url: "http://localhost:3000/dashboard?payment=complete" },
      },
    });

    await reply.code(201).send({
      paymentLinkId: link.id,
      url: link.url,
    });
  });
}
