
import { z } from "zod";

export const listCommentaryQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const createCommentarySchema = z.object({
  matchEventId: z.number().int().positive().optional(),

  minute: z.number().int().nonnegative().optional(),
  sequence: z.number().int(),
  period: z.string().optional(),

  eventType: z.string().trim().min(1),
  actor: z.string().optional(),
  team: z.string().optional(),
  message: z.string().trim().min(1),

  metadata: z.record(z.string(), z.unknown()).optional(),
  tags: z.array(z.string()).optional(),

  generatedBy: z.enum(["template", "ai", "manual"]).default("template"),
});
