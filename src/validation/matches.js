
import { z } from "zod";

export const MATCH_STATUS = {
  SCHEDULED: "scheduled",
  LIVE: "live",
  HALFTIME: "halftime",
  FINISHED: "finished",
  POSTPONED: "postponed",
  CANCELLED: "cancelled",
  SUSPENDED: "suspended",
};

export const MATCH_SOURCE = {
  SIMULATOR: "simulator",
  EXTERNAL_API: "external_api",
  MANUAL: "manual",
};

export const listMatchesQuerySchema = z.object({
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const matchIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const createMatchSchema = z
  .object({
    sport: z.string().trim().min(1),
    homeTeam: z.string().trim().min(1),
    awayTeam: z.string().trim().min(1),

    // Source and provider identity
    source: z
      .enum(["simulator", "external_api", "manual"])
      .default("manual"),
    provider: z.string().trim().min(1).nullable().optional(),
    externalMatchId: z.string().trim().min(1).nullable().optional(),

    // Match metadata
    competition: z.record(z.string(), z.unknown()).nullable().optional(),
    venue: z.record(z.string(), z.unknown()).nullable().optional(),
    clock: z.record(z.string(), z.unknown()).nullable().optional(),

    startTime: z.iso.datetime(),
    endTime: z.iso.datetime().nullable().optional(),

    homeScore: z.coerce.number().int().nonnegative().optional(),
    awayScore: z.coerce.number().int().nonnegative().optional(),
  })
  .superRefine((data, context) => {
    if (data.endTime) {
      const startTimestamp = Date.parse(data.startTime);
      const endTimestamp = Date.parse(data.endTime);

      if (endTimestamp <= startTimestamp) {
        context.addIssue({
          code: "custom",
          path: ["endTime"],
          message: "endTime must be after startTime",
        });
      }
    }

    if (
      data.source === "external_api" &&
      (!data.provider || !data.externalMatchId)
    ) {
      context.addIssue({
        code: "custom",
        path: ["externalMatchId"],
        message:
          "provider and externalMatchId are required for external API matches",
      });
    }
  });

export const updateScoreSchema = z.object({
  homeScore: z.coerce.number().int().nonnegative(),
  awayScore: z.coerce.number().int().nonnegative(),
});
