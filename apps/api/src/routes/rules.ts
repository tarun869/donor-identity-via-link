import type { FastifyInstance } from "fastify";
import { db } from "../lib/db.js";
import { DonorRuleUpdateSchema } from "../schemas/donorRule.js";

export async function rulesRoutes(fastify: FastifyInstance) {
  fastify.get<{ Params: { id: string } }>(
    "/donors/:id/rules",
    async (req, reply) => {
      const rules = await db.donorRule.findMany({
        where: { donorId: req.params["id"] },
        orderBy: { version: "desc" },
      });

      return {
        rules: rules.map(deserializeRule),
      };
    }
  );

  fastify.get<{ Params: { id: string; ruleId: string } }>(
    "/donors/:id/rules/:ruleId",
    async (req, reply) => {
      const rule = await db.donorRule.findFirst({
        where: {
          id: req.params["ruleId"],
          donorId: req.params["id"],
        },
      });

      if (!rule) {
        await reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Rule not found" },
        });
        return;
      }

      return { rule: deserializeRule(rule) };
    }
  );

  fastify.put<{ Params: { id: string; ruleId: string } }>(
    "/donors/:id/rules/:ruleId",
    async (req, reply) => {
      const body = DonorRuleUpdateSchema.safeParse(req.body);
      if (!body.success) {
        await reply.code(400).send({
          error: { code: "VALIDATION_ERROR", message: body.error.message },
        });
        return;
      }

      const existing = await db.donorRule.findFirst({
        where: { id: req.params["ruleId"], donorId: req.params["id"] },
      });

      if (!existing) {
        await reply.code(404).send({
          error: { code: "NOT_FOUND", message: "Rule not found" },
        });
        return;
      }

      const updated = await db.donorRule.update({
        where: { id: req.params["ruleId"] },
        data: {
          version: existing.version + 1,
          ...(body.data.budget && { budget: JSON.stringify(body.data.budget) }),
          ...(body.data.causes && { causes: JSON.stringify(body.data.causes) }),
          ...(body.data.geoPreference && { geoPreference: JSON.stringify(body.data.geoPreference) }),
          ...(body.data.constraints && { constraints: JSON.stringify(body.data.constraints) }),
          ...(body.data.triggers && { triggers: JSON.stringify(body.data.triggers) }),
          ...(body.data.style && { style: body.data.style }),
          ...(typeof body.data.approvalRequired === "boolean" && {
            approvalRequired: body.data.approvalRequired,
          }),
          ...(body.data.caps && { caps: JSON.stringify(body.data.caps) }),
          ...(body.data.notes !== undefined && { notes: body.data.notes }),
        },
      });

      return { rule: deserializeRule(updated) };
    }
  );
}

function deserializeRule(rule: {
  id: string;
  donorId: string;
  version: number;
  budget: string;
  causes: string;
  geoPreference: string;
  constraints: string;
  triggers: string;
  style: string;
  approvalRequired: boolean;
  caps: string;
  notes: string | null;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    ...rule,
    budget: JSON.parse(rule.budget),
    causes: JSON.parse(rule.causes),
    geoPreference: JSON.parse(rule.geoPreference),
    constraints: JSON.parse(rule.constraints),
    triggers: JSON.parse(rule.triggers),
    caps: JSON.parse(rule.caps),
  };
}
