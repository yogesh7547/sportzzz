import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// Match lifecycle
export const matchStatus = pgEnum("match_status", [
  "scheduled",
  "live",
  "halftime",
  "finished",
  "postponed",
  "cancelled",
  "suspended",
]);

// Where the match data originates
export const matchSource = pgEnum("match_source", [
  "simulator",
  "external_api",
  "manual",
]);

export const matches = pgTable(
  "matches",
  {
    id: serial("id").primaryKey(),

    // Identity and provider information
    source: matchSource("source").notNull().default("manual"),
    provider: text("provider"),
    externalMatchId: text("external_match_id"),

    sport: text("sport").notNull(),

    // Team information (we can normalize into teams later)
    homeTeam: text("home_team").notNull(),
    awayTeam: text("away_team").notNull(),
    homeTeamLogo: text("home_team_logo"),
    awayTeamLogo: text("away_team_logo"),

    // Match state
    status: matchStatus("status").notNull().default("scheduled"),
    homeScore: integer("home_score").notNull().default(0),
    awayScore: integer("away_score").notNull().default(0),

    // Optional display and match metadata
    competition: jsonb("competition"),
    venue: jsonb("venue"),
    clock: jsonb("clock"),

    startTime: timestamp("start_time", { withTimezone: true }).notNull(),
    endTime: timestamp("end_time", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("matches_status_start_time_idx").on(table.status, table.startTime),

    uniqueIndex("matches_provider_external_id_idx").on(
      table.provider,
      table.externalMatchId,
    ),
  ],
);

// Actual events that happen during a match
export const matchEvents = pgTable(
  "match_events",
  {
    id: serial("id").primaryKey(),

    matchId: integer("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),

    provider: text("provider"),
    externalEventId: text("external_event_id"),

    type: text("type").notNull(),

    minute: integer("minute"),
    addedTime: integer("added_time"),
    period: text("period"),

    team: text("team"),
    player: text("player"),
    relatedPlayer: text("related_player"),

    description: text("description"),
    details: jsonb("details"),

    occurredAt: timestamp("occurred_at", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("match_events_match_id_idx").on(table.matchId),

    uniqueIndex("match_events_match_provider_external_id_idx").on(
      table.matchId,
      table.provider,
      table.externalEventId,
    ),
  ],
);

// Generated or template-based descriptions of match events
export const commentary = pgTable(
  "commentary",
  {
    id: serial("id").primaryKey(),

    matchId: integer("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),

    // Optional link to the actual event
    matchEventId: integer("match_event_id").references(() => matchEvents.id, {
      onDelete: "set null",
    }),

    minute: integer("minute"),
    sequence: integer("sequence").notNull(),
    period: text("period"),
    eventType: text("event_type").notNull(),

    actor: text("actor"),
    team: text("team"),

    message: text("message").notNull(),

    // ai, template, or manual
    generatedBy: text("generated_by").notNull().default("template"),

    metadata: jsonb("metadata"),
    tags: text("tags").array().notNull().default([]),

    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("commentary_match_sequence_idx").on(table.matchId, table.sequence),
  ],
);
