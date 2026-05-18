import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db.js";
import { stripe } from "../lib/stripe.js";
import { env } from "../env.js";

const ApproveBodySchema = z.object({
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

export async function approvalsRoutes(fastify: FastifyInstance) {
  fastify.get("/approvals", async (req) => {
    const query = req.query as {
      donorId?: string;
      status?: string;
      limit?: string;
    };
    const limit = parseInt(query.limit ?? "20", 10);

    const approvals = await db.approval.findMany({
      where: {
        ...(query.donorId && { donorId: query.donorId }),
        ...(query.status && { status: query.status }),
      },
      include: {
        donor: { select: { id: true, name: true, email: true } },
        decision: {
          include: {
            nonprofit: true,
          },
        },
        triggerEvent: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return {
      approvals: approvals.map((a) => ({
        ...a,
        decision: {
          ...a.decision,
          scoreBreakdown: JSON.parse(a.decision.scoreBreakdown),
        },
      })),
    };
  });

  fastify.get<{ Params: { id: string } }>(
    "/approvals/:id",
    async (req, reply) => {
      const approval = await db.approval.findUnique({
        where: { id: req.params["id"] },
        include: {
          donor: true,
          decision: { include: { nonprofit: true } },
          triggerEvent: true,
        },
      });

      if (!approval) {
        await reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Approval not found" },
        });
        return;
      }

      return { approval };
    }
  );

  // POST /approvals/:id/approve — create Stripe Checkout Session, return URL
  fastify.post<{ Params: { id: string } }>(
    "/approvals/:id/approve",
    async (req, reply) => {
      const body = ApproveBodySchema.safeParse(req.body ?? {});
      if (!body.success) {
        await reply.code(400).send({
          error: { code: "VALIDATION_ERROR", message: body.error.message },
        });
        return;
      }

      const approval = await db.approval.findUnique({
        where: { id: req.params["id"] },
        include: {
          donor: true,
          decision: { include: { nonprofit: true } },
          triggerEvent: true,
        },
      });

      if (!approval) {
        await reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Approval not found" },
        });
        return;
      }

      if (approval.status !== "pending") {
        await reply.code(409).send({
          error: {
            code: "INVALID_STATE",
            message: `Approval is already ${approval.status}`,
          },
        });
        return;
      }

      const successUrl =
        body.data.successUrl ??
        `${env.WEB_URL}/dashboard?approved=${approval.id}`;
      const cancelUrl =
        body.data.cancelUrl ??
        `${env.WEB_URL}/approvals?cancelled=${approval.id}`;

      // Create Stripe Checkout Session
      const session = await stripe.checkout.sessions.create({
        mode: "payment",
        payment_method_types: ["card", "link"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: `Donation to ${approval.decision.nonprofit.name}`,
                description: approval.reason,
              },
              unit_amount: Math.round(approval.amount * 100),
            },
            quantity: 1,
          },
        ],
        metadata: {
          donorId: approval.donorId,
          ruleId: approval.decision.donorRuleId,
          triggerEventId: approval.triggerEventId,
          decisionId: approval.decisionId,
          approvalId: approval.id,
          nonprofitId: approval.decision.nonprofitId,
          source: "donor-identity-via-link",
        },
        client_reference_id: approval.donorId,
        customer_email: approval.donor.email,
        success_url: successUrl,
        cancel_url: cancelUrl,
      });

      await db.approval.update({
        where: { id: approval.id },
        data: {
          status: "approved",
          stripeSessionId: session.id,
          stripeSessionUrl: session.url,
        },
      });

      return {
        approvalId: approval.id,
        sessionId: session.id,
        sessionUrl: session.url,
      };
    }
  );

  // POST /approvals/:id/reject
  fastify.post<{ Params: { id: string } }>(
    "/approvals/:id/reject",
    async (req, reply) => {
      const approval = await db.approval.findUnique({
        where: { id: req.params["id"] },
      });

      if (!approval) {
        await reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Approval not found" },
        });
        return;
      }

      if (approval.status !== "pending") {
        await reply.code(409).send({
          error: {
            code: "INVALID_STATE",
            message: `Approval is already ${approval.status}`,
          },
        });
        return;
      }

      const updated = await db.approval.update({
        where: { id: approval.id },
        data: { status: "rejected" },
      });

      return { approval: updated };
    }
  );
}
