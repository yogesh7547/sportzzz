
import { and, eq } from "drizzle-orm";

import { db } from "../db/db.js";
import { matches, matchEvents } from "../db/schema.js";

export async function createMatchEvent({ matchId, eventData }) {
  // 1. Verify that the match exists.
  const [match] = await db
    .select({ id: matches.id })
    .from(matches)
    .where(eq(matches.id, matchId))
    .limit(1);

  if (!match) {
    return { status: "match_not_found" };
  }

  // 2. Convert the timestamp string into a JavaScript Date.
  const { occurredAt, ...rest } = eventData;

  // 3. Attempt to insert the event.
  // PostgreSQL ignores the insertion if this event identity
  // already exists.
  const [createdEvent] = await db
    .insert(matchEvents)
    .values({
      matchId,
      ...rest,
      occurredAt: occurredAt ? new Date(occurredAt) : occurredAt,
    })
    .onConflictDoNothing({
      target: [
        matchEvents.matchId,
        matchEvents.provider,
        matchEvents.externalEventId,
      ],
    })
    .returning();

  // 4. If insertion succeeded, return the new event.
  if (createdEvent) {
    return {
      status: "created",
      event: createdEvent,
    };
  }

  // 5. If insertion was skipped, retrieve the existing event.
  const [existingEvent] = await db
    .select()
    .from(matchEvents)
    .where(
      and(
        eq(matchEvents.matchId, matchId),
        eq(matchEvents.provider, eventData.provider),
        eq(matchEvents.externalEventId, eventData.externalEventId),
      ),
    )
    .limit(1);

  if (existingEvent) {
    return {
      status: "duplicate",
      event: existingEvent,
    };
  }

  throw new Error("Event insertion was skipped, but no existing event was found.");
}
