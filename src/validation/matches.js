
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

// Reusable status validation
export const matchStatusSchema = z.enum([
  "scheduled",
  "live",
  "halftime",
  "finished",
  "postponed",
  "cancelled",
  "suspended",
]);

// Competition metadata
export const competitionSchema = z.object({
  name: z.string().trim().min(1),
  country: z.string().trim().nullable().optional(),
  season: z.string().trim().nullable().optional(),
});

// Venue metadata
export const venueSchema = z.object({
  name: z.string().trim().min(1),
  city: z.string().trim().nullable().optional(),
  country: z.string().trim().nullable().optional(),
});

// Live match clock
export const matchClockSchema = z.object({
  minute: z.number().int().nonnegative().nullable().optional(),
  addedTime: z.number().int().nonnegative().nullable().optional(),
  period: z.string().trim().nullable().optional(),
});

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

    homeTeamLogo: z.url().nullable().optional(),
    awayTeamLogo: z.url().nullable().optional(),

    status: matchStatusSchema.optional(),

    source: z.enum([
      "simulator",
      "external_api",
      "manual",
    ]).default("manual"),

    provider: z.string().trim().min(1).nullable().optional(),
    externalMatchId: z.string().trim().min(1).nullable().optional(),

    competition: competitionSchema.nullable().optional(),
    venue: venueSchema.nullable().optional(),
    clock: matchClockSchema.nullable().optional(),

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

    if (
      data.status === "live" &&
      data.clock?.minute == null
    ) {
      // A live match can initially have an unknown minute.
      // This is intentionally not a validation error.
    }
  });

export const updateScoreSchema = z.object({
  homeScore: z.coerce.number().int().nonnegative(),
  awayScore: z.coerce.number().int().nonnegative(),
});
