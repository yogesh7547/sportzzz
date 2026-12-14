
import { eq, max } from "drizzle-orm";

import { db } from "../../db/db.js";
import { matches, commentary } from "../../db/schema.js";

import { aiConfig } from "./ai.config.js";
import { generateWithGroq } from "./providers/groq.provider.js";

const COMMENTARY_EVENTS = new Set([
  "goal",
  "penalty",
  "red_card",
  "yellow_card",
  "substitution",
]);

export async function generateEventCommentary({
  matchId,
  event,
  broadcastCommentary,
}) {
  try {
    const eventType = event.type.toLowerCase().trim().replace(/\s+/g, "_");

    if (!COMMENTARY_EVENTS.has(eventType)) {
      return;
    }

    const [match] = await db
      .select({
        id: matches.id,
        homeTeam: matches.homeTeam,
        awayTeam: matches.awayTeam,
        homeScore: matches.homeScore,
        awayScore: matches.awayScore,
        status: matches.status,
      })
      .from(matches)
      .where(eq(matches.id, matchId))
      .limit(1);

    if (!match) {
      console.error(`[AI] Match ${matchId} not found.`);
      return;
    }

    const context = { match, event };

    console.log(`[AI] Generating commentary with ${aiConfig.provider}`);

    const message = await generateWithGroq(context);

    const [latest] = await db
      .select({
        value: max(commentary.sequence),
      })
      .from(commentary)
      .where(eq(commentary.matchId, matchId));

    const sequence = (latest?.value ?? 0) + 1;

    const [createdCommentary] = await db
      .insert(commentary)
      .values({
        matchId,
        matchEventId: event.id,
        minute: event.minute,
        sequence,
        period: event.period,
        eventType: event.type,
        actor: event.player,
        team: event.team,
        message,
        generatedBy: "ai",
        metadata: {
          provider: aiConfig.provider,
        },
      })
      .returning();

    console.log(`[AI] Commentary generated using ${aiConfig.provider}`);

    broadcastCommentary?.(matchId, createdCommentary);
  } catch (error) {
    console.error("[AI] Commentary generation failed:", error.message);
  }
}
