import { z } from "zod";

export const createMatchEventSchema = z
  .object({
    provider: z.string().trim().min(1).nullable().optional(),
    externalEventId: z.string().trim().min(1).nullable().optional(),

    type: z.string().trim().min(1),

    minute: z.number().int().nonnegative().nullable().optional(),
    addedTime: z.number().int().nonnegative().nullable().optional(),
    period: z.string().optional(),

    team: z.string().optional(),
    player: z.string().optional(),
    relatedPlayer: z.string().optional(),

    description: z.string().optional(),
    details: z.record(z.string(), z.unknown()).optional(),

    occurredAt: z.iso.datetime().nullable().optional(),
  })
  .superRefine((data, context) => {
    const hasProvider = Boolean(data.provider);
    const hasExternalEventId = Boolean(data.externalEventId);

    if (hasProvider !== hasExternalEventId) {
      context.addIssue({
        code: "custom",
        path: ["externalEventId"],
        message:
          "provider and externalEventId must either both be provided or both be omitted.",
      });
    }
  });

export const listMatchEventsQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).default(50),

  beforeId: z.coerce.number().int().positive().optional(),
});
