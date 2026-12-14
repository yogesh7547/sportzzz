import { Router } from "express";

import { and, desc, eq, lt } from "drizzle-orm";

import { db } from "../db/db.js";
import { matches, matchEvents } from "../db/schema.js";

import { matchIdParamSchema } from "../validation/matches.js";
import {
  createMatchEventSchema,
  listMatchEventsQuerySchema,
} from "../validation/events.js";

import { createMatchEvent } from "../services/event.service.js";
import { generateEventCommentary } from "../services/ai/ai.service.js";

export const eventRouter = Router({ mergeParams: true });

eventRouter.get("/", async (req, res) => {
  // 1. Validate match ID.
  const paramsResult = matchIdParamSchema.safeParse(req.params);

  if (!paramsResult.success) {
    return res.status(400).json({
      error: "Invalid match ID.",
      details: paramsResult.error.issues,
    });
  }

  // 2. Validate pagination query parameters.
  const queryResult = listMatchEventsQuerySchema.safeParse(req.query);

  if (!queryResult.success) {
    return res.status(400).json({
      error: "Invalid query parameters.",
      details: queryResult.error.issues,
    });
  }

  try {
    const matchId = paramsResult.data.id;
    const { limit, beforeId } = queryResult.data;

    // 3. Check whether the match exists.
    const [match] = await db
      .select({ id: matches.id })
      .from(matches)
      .where(eq(matches.id, matchId))
      .limit(1);

    if (!match) {
      return res.status(404).json({
        error: "Match not found.",
      });
    }

    // 4. Build the event query.
    const conditions = [eq(matchEvents.matchId, matchId)];

    if (beforeId !== undefined) {
      conditions.push(lt(matchEvents.id, beforeId));
    }

    // 5. Fetch one extra event to determine whether more exist.
    const events = await db
      .select()
      .from(matchEvents)
      .where(and(...conditions))
      .orderBy(desc(matchEvents.id))
      .limit(limit + 1);

    const hasMore = events.length > limit;

    // Remove the extra event used for pagination detection.
    const data = events.slice(0, limit);

    // The last returned event becomes the next cursor.
    const nextCursor =
      hasMore && data.length > 0 ? data[data.length - 1].id : null;

    return res.status(200).json({
      data,
      pagination: {
        limit,
        hasMore,
        nextCursor,
      },
    });
  } catch (error) {
    console.error("Failed to fetch match events:", error);

    return res.status(500).json({
      error: "Failed to fetch match events.",
    });
  }
});

eventRouter.post("/", async (req, res) => {
  // 1. Validate match ID from URL.
  const paramsResult = matchIdParamSchema.safeParse(req.params);

  if (!paramsResult.success) {
    return res.status(400).json({
      error: "Invalid match ID.",
      details: paramsResult.error.issues,
    });
  }

  // 2. Validate event payload.
  const bodyResult = createMatchEventSchema.safeParse(req.body);

  if (!bodyResult.success) {
    return res.status(400).json({
      error: "Invalid event payload.",
      details: bodyResult.error.issues,
    });
  }

  try {
    const matchId = paramsResult.data.id;
    const eventData = bodyResult.data;

    // 3. Delegate business logic to the service.
    const result = await createMatchEvent({
      matchId,
      eventData,
    });

    // 4. Handle missing match.
    if (result.status === "match_not_found") {
      return res.status(404).json({
        error: "Match not found.",
      });
    }

    // 5. Handle duplicate event.
    if (result.status === "duplicate") {
      return res.status(200).json({
        data: result.event,
        duplicate: true,
      });
    }

    // 6. Broadcast the newly created event immediately.
    req.app.locals.broadcastMatchEvent?.(matchId, result.event);

    // 7. Generate AI commentary in the background.
    void generateEventCommentary({
      matchId,
      event: result.event,
      broadcastCommentary: req.app.locals.broadcastCommentary,
    });

    return res.status(201).json({
      data: result.event,
      duplicate: false,
    });
  } catch (error) {
    console.error("Failed to create match event:", error);

    return res.status(500).json({
      error: "Failed to create match event.",
    });
  }
});
