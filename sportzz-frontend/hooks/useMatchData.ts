import { useCallback, useEffect, useRef, useState } from "react";
import { fetchMatchCommentary, fetchMatches, fetchMatchEvents } from "../services/api";
import { Commentary, Match, WSMessage, MatchEvent } from "../types";
import { useWebSocket } from "./useWebSocket";

const mergeMatchEvents = (
  existing: MatchEvent[],
  incoming: MatchEvent[]
): MatchEvent[] => {
  const eventsById = new Map<string, MatchEvent>();

  existing.forEach((event) => {
    eventsById.set(String(event.id), event);
  });

  incoming.forEach((event) => {
    eventsById.set(String(event.id), event);
  });

  return Array.from(eventsById.values()).sort((a, b) => {
    // Prefer the actual event timestamp when available.
    if (a.occurredAt && b.occurredAt) {
      const difference =
        Date.parse(a.occurredAt) - Date.parse(b.occurredAt);

      if (difference !== 0) return difference;
    }

    // Otherwise, use the match minute.
    if (a.minute != null && b.minute != null && a.minute !== b.minute) {
      return a.minute - b.minute;
    }

    // Fall back to database insertion time.
    const timeDifference =
      Date.parse(a.createdAt) - Date.parse(b.createdAt);

    if (timeDifference !== 0) return timeDifference;

    return Number(a.id) - Number(b.id);
  });
};

interface UseMatchData {
  matches: Match[];
  isLoading: boolean;
  error: string | null;
  commentary: Commentary[];
  isCommentaryLoading: boolean;
  events: MatchEvent[];
  isEventsLoading: boolean;
  wsError: string | null;
  status: ReturnType<typeof useWebSocket>["status"];
  activeMatchId: string | number | null;
  newMatchesCount: number;
  dismissNewMatches: () => void;
  watchMatch: (id: string | number) => void;
  unwatchMatch: (id: string | number) => void;
  reloadMatches: () => void;
}

export const useMatchData = (): UseMatchData => {
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentary, setCommentary] = useState<Commentary[]>([]);
  const [isCommentaryLoading, setIsCommentaryLoading] = useState(false);
  const [events, setEvents] = useState<MatchEvent[]>([]);
  const [isEventsLoading, setIsEventsLoading] = useState(false);
  const [wsError, setWsError] = useState<string | null>(null);
  const [activeMatchId, setActiveMatchId] = useState<string | number | null>(null);
  const [newMatchesCount, setNewMatchesCount] = useState(0);
  const latestMatchIdRef = useRef<string | number | null>(null);
  const subscribedMatchIdsRef = useRef(new Set<string>());
  const hasLoadedRef = useRef(false);
  const knownMatchIdsRef = useRef(new Set<string>());
  const newMatchesTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasConnectedOnceRef = useRef(false);

  const handleWSMessage = useCallback((msg: WSMessage) => {
    switch (msg.type) {
      case "score_update":
        setMatches((prevMatches) =>
          prevMatches.map((match) => {
            if (match.id === Number(msg.matchId)) {
              return {
                ...match,
                homeScore: msg.data.homeScore,
                awayScore: msg.data.awayScore,
              };
            }

            return match;
          })
        );
        break;
      case "commentary": {
        if (
          latestMatchIdRef.current == null ||
          msg.data.matchId != latestMatchIdRef.current
        ) {
          return;
        }
        const normalized = {
          ...msg.data,
          createdAt: msg.data.createdAt ?? new Date().toISOString(),
        };
        setCommentary((prev) => [normalized, ...prev]);
        break;
      }
      case "match_event": {
        if (
          latestMatchIdRef.current == null ||
          String(msg.data.matchId) !== String(latestMatchIdRef.current)
        ) {
          return;
        }

        setEvents((prev) => mergeMatchEvents(prev, [msg.data]));
        break;
      }
      case "error":
        setWsError(`${msg.code}: ${msg.message}`);
        break;
      case "subscribed":
      case "unsubscribed":
      case "subscribed_all":
      case "unsubscribed_all":
      case "subscriptions":
      case "welcome":
      case "pong":
        break;
      default:
        break;
    }
  }, []);

  const {
    status,
    connectGlobal,
    subscribeMatch,
    unsubscribeMatch,
  } = useWebSocket(handleWSMessage);

  const loadMatchEvents = useCallback(
    async (id: string | number, showLoading = true) => {
      if (showLoading) {
        setIsEventsLoading(true);
      }

      try {
        const response = await fetchMatchEvents(id, 50);

        if (String(latestMatchIdRef.current) !== String(id)) {
          return;
        }

        setEvents((prev) =>
          mergeMatchEvents(prev, response.data || [])
        );
      } catch (error) {
        console.error("[Events] Failed to load match events:", error);
      } finally {
        if (
          showLoading &&
          String(latestMatchIdRef.current) === String(id)
        ) {
          setIsEventsLoading(false);
        }
      }
    },
    []
  );

  const loadMatches = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const data = await fetchMatches(100);
      const nextMatches = data.data || [];
      const nextMatchIds = new Set(nextMatches.map((match) => String(match.id)));
      setMatches((prevMatches) => {
        const prevById = new Map(
          prevMatches.map((match) => [String(match.id), match])
        );
        return nextMatches.map((match) => {
          const matchId = String(match.id);
          const prev = prevById.get(matchId);
          if (prev && !subscribedMatchIdsRef.current.has(matchId)) {
            return {
              ...match,
              homeScore: prev.homeScore,
              awayScore: prev.awayScore,
            };
          }
          return match;
        });
      });
      if (knownMatchIdsRef.current.size > 0) {
        let newCount = 0;
        nextMatchIds.forEach((matchId) => {
          if (!knownMatchIdsRef.current.has(matchId)) {
            newCount += 1;
          }
        });
        if (newCount > 0) {
          setNewMatchesCount((prev) => prev + newCount);
          if (newMatchesTimeoutRef.current) {
            clearTimeout(newMatchesTimeoutRef.current);
          }
          newMatchesTimeoutRef.current = setTimeout(() => {
            setNewMatchesCount(0);
            newMatchesTimeoutRef.current = null;
          }, 5000);
        }
      }
      knownMatchIdsRef.current = nextMatchIds;

      nextMatches.forEach((match) => {
        const matchId = String(match.id);
        if (subscribedMatchIdsRef.current.has(matchId) && match.status.toLowerCase() === "finished") {
          subscribedMatchIdsRef.current.delete(matchId);
          unsubscribeMatch(match.id);
          if (String(latestMatchIdRef.current) === matchId) {
            setActiveMatchId(null);
            latestMatchIdRef.current = null;

            setCommentary([]);
            setIsCommentaryLoading(false);

            setEvents([]);
            setIsEventsLoading(false);
          }
        }
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to load matches";
      setError(msg);
    } finally {
      if (!hasLoadedRef.current) {
        setIsLoading(false);
        hasLoadedRef.current = true;
      }
    }
  }, [unsubscribeMatch]);

  useEffect(() => {
    loadMatches();
  }, [loadMatches]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadMatches();
    }, 5000);
    return () => clearInterval(interval);
  }, [loadMatches]);

  useEffect(() => {
    connectGlobal();
  }, [connectGlobal]);

  useEffect(() => {
    if (status !== "connected") return;

    if (
      hasConnectedOnceRef.current &&
      latestMatchIdRef.current != null
    ) {
      void loadMatchEvents(latestMatchIdRef.current, false);
    }

    hasConnectedOnceRef.current = true;
  }, [status, loadMatchEvents]);

  useEffect(() => {
    latestMatchIdRef.current = activeMatchId;
  }, [activeMatchId]);

  useEffect(() => {
    return () => {
      if (newMatchesTimeoutRef.current) {
        clearTimeout(newMatchesTimeoutRef.current);
      }
    };
  }, []);

  const dismissNewMatches = useCallback(() => {
    if (newMatchesTimeoutRef.current) {
      clearTimeout(newMatchesTimeoutRef.current);
      newMatchesTimeoutRef.current = null;
    }
    setNewMatchesCount(0);
  }, []);

  const watchMatch = useCallback(
    (id: string | number) => {
      setCommentary([]);
      setIsCommentaryLoading(true);

      setEvents([]);
      setIsEventsLoading(true);

      setWsError(null);
      latestMatchIdRef.current = id;
      if (activeMatchId != null && activeMatchId != id) {
        const previousId = String(activeMatchId);
        subscribedMatchIdsRef.current.delete(previousId);
        unsubscribeMatch(activeMatchId);
      }
      setActiveMatchId(id);

      const matchId = String(id);
      subscribedMatchIdsRef.current.add(matchId);
      subscribeMatch(id);

      void loadMatchEvents(id);

      fetchMatchCommentary(id)
        .then((data) => {
          if (latestMatchIdRef.current == id) {
            setCommentary(data.data || []);
          }
        })
        .catch(() => {
          if (latestMatchIdRef.current == id) {
            setCommentary([]);
          }
        })
        .finally(() => {
          if (latestMatchIdRef.current == id) {
            setIsCommentaryLoading(false);
          }
        });
    },
    [activeMatchId, subscribeMatch, unsubscribeMatch, loadMatchEvents]
  );

  const unwatchMatch = useCallback(
    (id: string | number) => {
      unsubscribeMatch(id);
      const matchId = String(id);
      subscribedMatchIdsRef.current.delete(matchId);
      if (activeMatchId == id) {
        setActiveMatchId(null);
        latestMatchIdRef.current = null;
        setCommentary([]);
        setIsCommentaryLoading(false);
        setEvents([]);
        setIsEventsLoading(false);
      }
    },
    [activeMatchId, unsubscribeMatch]
  );

  return {
    matches,
    isLoading,
    error,
    commentary,
    isCommentaryLoading,
    events,
    isEventsLoading,
    wsError,
    status,
    activeMatchId,
    newMatchesCount,
    dismissNewMatches,
    watchMatch,
    unwatchMatch,
    reloadMatches: loadMatches,

  };
};
