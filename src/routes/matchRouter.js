
import { Router } from "express";
import { desc, eq } from "drizzle-orm";

import {
  MATCH_STATUS,
  createMatchSchema,
  listMatchesQuerySchema,
  matchIdParamSchema,
  updateScoreSchema,
} from "../validation/matches.js";

import { db } from "../db/db.js";
import { matches } from "../db/schema.js";

export const matchRouter = Router();

const MAX_LIMIT = 100;

matchRouter.get("/", async (req, res) => {
  const parsed = listMatchesQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid query.",
      details: parsed.error.issues,
    });
  }

  const limit = Math.min(parsed.data.limit ?? 50, MAX_LIMIT);

  try {
    const data = await db
      .select()
      .from(matches)
      .limit(limit)
      .orderBy(desc(matches.createdAt));

    return res.status(200).json({ data });
  } catch (error) {
    console.error("Error fetching matches:", error);

    return res.status(500).json({
      error: "Failed to fetch matches.",
    });
  }
});

matchRouter.post("/", async (req, res) => {
  const parsed = createMatchSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid payload.",
      details: parsed.error.issues,
    });
  }

  const {
    startTime,
    endTime,
    homeScore,
    awayScore,
    ...matchData
  } = parsed.data;

  try {
    const [createdMatch] = await db
      .insert(matches)
      .values({
        ...matchData,
        startTime: new Date(startTime),
        endTime: endTime ? new Date(endTime) : null,
        homeScore: homeScore ?? 0,
        awayScore: awayScore ?? 0,
        status: MATCH_STATUS.SCHEDULED,
      })
      .returning();

    req.app.locals.broadcastMatchCreated?.(createdMatch);

    return res.status(201).json({ data: createdMatch });
  } catch (error) {
    console.error("Error creating match:", error);

    // PostgreSQL unique constraint violation
    if (error.code === "23505") {
      return res.status(409).json({
        error: "A match with this provider identity already exists.",
      });
    }

    return res.status(500).json({
      error: "Failed to create match.",
    });
  }
});

matchRouter.patch("/:id/score", async (req, res) => {
  const paramsResult = matchIdParamSchema.safeParse(req.params);

  if (!paramsResult.success) {
    return res.status(400).json({
      error: "Invalid match ID.",
      details: paramsResult.error.issues,
    });
  }

  const bodyResult = updateScoreSchema.safeParse(req.body);

  if (!bodyResult.success) {
    return res.status(400).json({
      error: "Invalid score payload.",
      details: bodyResult.error.issues,
    });
  }

  try {
    const { id } = paramsResult.data;
    const { homeScore, awayScore } = bodyResult.data;

    const [updatedMatch] = await db
      .update(matches)
      .set({
        homeScore,
        awayScore,
        updatedAt: new Date(),
      })
      .where(eq(matches.id, id))
      .returning();

    if (!updatedMatch) {
      return res.status(404).json({
        error: "Match not found.",
      });
    }

    req.app.locals.broadcastScoreUpdate?.({
      matchId: updatedMatch.id,
      homeScore: updatedMatch.homeScore,
      awayScore: updatedMatch.awayScore,
    });

    return res.status(200).json({ data: updatedMatch });
  } catch (error) {
    console.error("Failed to update score:", error);

    return res.status(500).json({
      error: "Failed to update score.",
    });
  }
});
