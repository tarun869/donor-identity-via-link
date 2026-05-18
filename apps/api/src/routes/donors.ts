import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { db } from "../lib/db.js";

const CreateDonorSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
});

export async function donorsRoutes(fastify: FastifyInstance) {
  fastify.get("/donors", async () => {
    const donors = await db.donor.findMany({
      include: {
        rules: { where: { active: true }, take: 1 },
        _count: { select: { donations: true, approvals: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return { donors };
  });

  fastify.get<{ Params: { id: string } }>("/donors/:id", async (req, reply) => {
    const donor = await db.donor.findUnique({
      where: { id: req.params["id"] },
      include: {
        rules: { where: { active: true }, orderBy: { version: "desc" }, take: 1 },
        donations: {
          include: { nonprofit: true },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        approvals: {
          where: { status: "pending" },
          include: {
            decision: { include: { nonprofit: true } },
            triggerEvent: true,
          },
        },
      },
    });

    if (!donor) {
      await reply.code(404).send({ error: { code: "NOT_FOUND", message: "Donor not found" } });
      return;
    }

    return { donor };
  });

  fastify.post("/donors", async (req, reply) => {
    const body = CreateDonorSchema.safeParse(req.body);
    if (!body.success) {
      await reply.code(400).send({
        error: { code: "VALIDATION_ERROR", message: body.error.message },
      });
      return;
    }

    const donor = await db.donor.create({ data: body.data });
    await reply.code(201).send({ donor });
  });
}
