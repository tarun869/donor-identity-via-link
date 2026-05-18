import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db.js";
import { fireSyntheticDisaster } from "../engines/trigger.js";

const SyntheticTriggerSchema = z.object({
  donorRuleId: z.string().optional(),
  incidentType: z.string().default("Hurricane"),
  state: z.string().default("FL"),
  location: z.string().default("Miami-Dade County, FL"),
  declarationTitle: z.string().default("HURRICANE RELIEF"),
});

export async function triggersRoutes(fastify: FastifyInstance) {
  fastify.get("/triggers", async (req) => {
    const query = req.query as { donorRuleId?: string; limit?: string };
    const limit = parseInt(query.limit ?? "20", 10);

    const events = await db.triggerEvent.findMany({
      where: query.donorRuleId
        ? { donorRuleId: query.donorRuleId }
        : undefined,
      include: {
        donorRule: { select: { donorId: true } },
        decisions: {
          include: { nonprofit: true },
          take: 1,
          orderBy: { createdAt: "desc" },
        },
      },
      orderBy: { firedAt: "desc" },
      take: limit,
    });

    return {
      triggers: events.map((e) => ({
        ...e,
        causeTags: JSON.parse(
          typeof e.causeTags === "string" ? e.causeTags : JSON.stringify(e.causeTags)
        ),
        rawPayload: e.rawPayload ? JSON.parse(e.rawPayload) : null,
      })),
    };
  });

  // POST /triggers/run — manually fire a synthetic disaster for demo
  fastify.post("/triggers/run", async (req, reply) => {
    const body = SyntheticTriggerSchema.safeParse(req.body);
    if (!body.success) {
      await reply.code(400).send({
        error: { code: "VALIDATION_ERROR", message: body.error.message },
      });
      return;
    }

    const result = await fireSyntheticDisaster(body.data);
    await reply.code(202).send({
      message: `Fired synthetic ${body.data.incidentType} trigger`,
      ...result,
    });
  });

  fastify.get<{ Params: { id: string } }>(
    "/triggers/:id",
    async (req, reply) => {
      const event = await db.triggerEvent.findUnique({
        where: { id: req.params["id"] },
        include: {
          decisions: { include: { nonprofit: true } },
          approval: true,
        },
      });

      if (!event) {
        await reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Trigger event not found" },
        });
        return;
      }

      return {
        trigger: {
          ...event,
          causeTags: JSON.parse(
            typeof event.causeTags === "string"
              ? event.causeTags
              : JSON.stringify(event.causeTags)
          ),
          rawPayload: event.rawPayload ? JSON.parse(event.rawPayload) : null,
        },
      };
    }
  );
}
