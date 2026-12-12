
import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";

import {
  createCommentarySchema,
  listCommentaryQuerySchema,
} from "../validation/commentary.js";

import { matchIdParamSchema } from "../validation/matches.js";
import { db } from "../db/db.js";
import { commentary, matchEvents } from "../db/schema.js";

export const commentaryRouter = Router({ mergeParams: true });

const MAX_LIMIT = 100;

commentaryRouter.get("/", async (req, res) => {
  const paramsResult = matchIdParamSchema.safeParse(req.params);

  if (!paramsResult.success) {
    return res.status(400).json({
      error: "Invalid match ID.",
      details: paramsResult.error.issues,
    });
  }

  const queryResult = listCommentaryQuerySchema.safeParse(req.query);

  if (!queryResult.success) {
    return res.status(400).json({
      error: "Invalid query parameters.",
      details: queryResult.error.issues,
    });
  }

  try {
    const { id: matchId } = paramsResult.data;
    const { limit = 10 } = queryResult.data;
    const safeLimit = Math.min(limit, MAX_LIMIT);

    const results = await db
      .select()
      .from(commentary)
      .where(eq(commentary.matchId, matchId))
      .orderBy(desc(commentary.createdAt))
      .limit(safeLimit);

    return res.status(200).json({ data: results });
  } catch (error) {
    console.error("Failed to fetch commentary:", error);

    return res.status(500).json({
      error: "Failed to fetch commentary.",
    });
  }
});

commentaryRouter.post("/", async (req, res) => {
  const paramsResult = matchIdParamSchema.safeParse(req.params);

  if (!paramsResult.success) {
    return res.status(400).json({
      error: "Invalid match ID.",
      details: paramsResult.error.issues,
    });
  }

  const bodyResult = createCommentarySchema.safeParse(req.body);

  if (!bodyResult.success) {
    return res.status(400).json({
      error: "Invalid commentary payload.",
      details: bodyResult.error.issues,
    });
  }

  try {
    const matchId = paramsResult.data.id;
    const {
      minute,
      matchEventId,
      ...rest
    } = bodyResult.data;

    // Ensure the linked event belongs to this match.
    if (matchEventId !== undefined) {
      const [event] = await db
        .select({ id: matchEvents.id })
        .from(matchEvents)
        .where(
          and(
            eq(matchEvents.id, matchEventId),
            eq(matchEvents.matchId, matchId),
          ),
        )
        .limit(1);

      if (!event) {
        return res.status(400).json({
          error: "The specified event does not belong to this match.",
        });
      }
    }

    const [createdCommentary] = await db
      .insert(commentary)
      .values({
        matchId,
        minute,
        matchEventId,
        ...rest,
      })
      .returning();

    req.app.locals.broadcastCommentary?.(
      createdCommentary.matchId,
      createdCommentary,
    );

    return res.status(201).json({ data: createdCommentary });
  } catch (error) {
    console.error("Failed to create commentary:", error);

    return res.status(500).json({
      error: "Failed to create commentary.",
    });
  }
});
