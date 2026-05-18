import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db.js";
import { chatTurn, finalizeRule } from "../engines/ruleCreation.js";
import type { ChatMessage } from "../engines/ruleCreation.js";

const ChatBodySchema = z.object({
  donorId: z.string().optional(),
  history: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string(),
    })
  ),
  message: z.string().min(1),
});

const FinalizeBodySchema = z.object({
  donorId: z.string(),
  history: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string(),
    })
  ),
});

export async function onboardingRoutes(fastify: FastifyInstance) {
  // POST /onboarding/chat — one turn of the guided conversation
  fastify.post("/onboarding/chat", async (req, reply) => {
    const body = ChatBodySchema.safeParse(req.body);
    if (!body.success) {
      await reply.code(400).send({
        error: { code: "VALIDATION_ERROR", message: body.error.message },
      });
      return;
    }

    const { history, message } = body.data;
    const response = await chatTurn(history as ChatMessage[], message);

    const updatedHistory: ChatMessage[] = [
      ...(history as ChatMessage[]),
      { role: "user", content: message },
      { role: "assistant", content: response },
    ];

    const isComplete = updatedHistory.filter((m) => m.role === "user").length >= 4;

    return {
      response,
      history: updatedHistory,
      isComplete,
    };
  });

  // POST /onboarding/finalize — extract DonorRule from conversation
  fastify.post("/onboarding/finalize", async (req, reply) => {
    const body = FinalizeBodySchema.safeParse(req.body);
    if (!body.success) {
      await reply.code(400).send({
        error: { code: "VALIDATION_ERROR", message: body.error.message },
      });
      return;
    }

    const { donorId, history } = body.data;

    const donor = await db.donor.findUnique({ where: { id: donorId } });
    if (!donor) {
      await reply.code(404).send({
        error: { code: "NOT_FOUND", message: "Donor not found" },
      });
      return;
    }

    const rule = await finalizeRule(history as ChatMessage[], donorId);

    // Deactivate any previous active rule for this donor
    await db.donorRule.updateMany({
      where: { donorId, active: true },
      data: { active: false },
    });

    // Persist the new rule
    const latestVersion = await db.donorRule.count({ where: { donorId } });
    const saved = await db.donorRule.create({
      data: {
        donorId,
        version: latestVersion + 1,
        budget: JSON.stringify(rule.budget),
        causes: JSON.stringify(rule.causes),
        geoPreference: JSON.stringify(rule.geoPreference),
        constraints: JSON.stringify(rule.constraints),
        triggers: JSON.stringify(rule.triggers),
        style: rule.style,
        approvalRequired: rule.approvalRequired,
        caps: JSON.stringify(rule.caps),
        notes: rule.notes,
        active: true,
      },
    });

    return {
      rule: {
        ...rule,
        id: saved.id,
        donorId: saved.donorId,
        version: saved.version,
      },
      ruleId: saved.id,
    };
  });
}
