
import { eq, max } from "drizzle-orm";

import { db } from "../../db/db.js";
import { matches, commentary } from "../../db/schema.js";

import { aiConfig } from "./ai.config.js";
import { generateWithGroq } from "./providers/groq.provider.js";
import { generateWithGemini } from "./providers/gemini.provider.js";

// Only generate commentary for events worth narrating.
const COMMENTARY_EVENTS = new Set([
  "goal",
  "penalty",
  "red_card",
  "yellow_card",
  "substitution",
]);

const providers = {
  groq: generateWithGroq,
  gemini: generateWithGemini,
};

async function generateWithFallback(context) {
  const primary = aiConfig.primaryProvider;
  const fallback = aiConfig.fallbackProvider;

  try {
    console.log(`[AI] Generating commentary with ${primary}`);

    const generate = providers[primary];

    if (!generate) {
      throw new Error(`Provider ${primary} is not implemented.`);
    }

    return {
      message: await generate(context),
      provider: primary,
    };
  } catch (primaryError) {
    console.error(`[AI] ${primary} failed:`, primaryError.message);
  }

  try {
    console.log(`[AI] Trying fallback provider: ${fallback}`);

    const generate = providers[fallback];

    if (!generate) {
      throw new Error(`Provider ${fallback} is not implemented.`);
    }

    return {
      message: await generate(context),
      provider: fallback,
    };
  } catch (fallbackError) {
    console.error(`[AI] ${fallback} fallback failed:`, fallbackError.message);
    return null;
  }
}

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

    // Fetch current match context.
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

    const context = {
      match,
      event,
    };

    const result = await generateWithFallback(context);

    if (!result) {
      return;
    }

    // Get the next commentary sequence for this match.
    const [latest] = await db
      .select({
        value: max(commentary.sequence),
      })
      .from(commentary)
      .where(eq(commentary.matchId, matchId));

    const sequence = (latest?.value ?? 0) + 1;

    // Persist generated commentary.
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
        message: result.message,
        generatedBy: "ai",
        metadata: {
          provider: result.provider,
        },
      })
      .returning();

    console.log(`[AI] Commentary generated using ${result.provider}`);

    // Broadcast only after successful persistence.
    broadcastCommentary?.(matchId, createdCommentary);
  } catch (error) {
    console.error("[AI] Commentary generation failed:", error);
  }
}
