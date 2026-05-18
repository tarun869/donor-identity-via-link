import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db.js";
import { runDecisionEngine } from "../engines/decision.js";

const DecisionBodySchema = z.object({
  triggerEventId: z.string(),
});

export async function decisionsRoutes(fastify: FastifyInstance) {
  fastify.post("/decisions", async (req, reply) => {
    const body = DecisionBodySchema.safeParse(req.body);
    if (!body.success) {
      await reply.code(400).send({
        error: { code: "VALIDATION_ERROR", message: body.error.message },
      });
      return;
    }

    const decisionId = await runDecisionEngine(body.data.triggerEventId);

    if (!decisionId) {
      await reply.code(422).send({
        error: {
          code: "NO_MATCH",
          message: "No eligible nonprofits found for this trigger event",
        },
      });
      return;
    }

    const decision = await db.decision.findUnique({
      where: { id: decisionId },
      include: { nonprofit: true, approval: true },
    });

    await reply.code(201).send({ decision });
  });

  fastify.get<{ Params: { id: string } }>("/decisions/:id", async (req, reply) => {
    const decision = await db.decision.findUnique({
      where: { id: req.params["id"] },
      include: {
        nonprofit: true,
        triggerEvent: true,
        approval: true,
      },
    });

    if (!decision) {
      await reply.code(404).send({
        error: { code: "NOT_FOUND", message: "Decision not found" },
      });
      return;
    }

    return {
      decision: {
        ...decision,
        scoreBreakdown: JSON.parse(decision.scoreBreakdown),
      },
    };
  });
}
