

export interface Competition {
  name: string;
  country?: string | null;
  season?: string | null;
}

export interface Venue {
  name: string;
  city?: string | null;
  country?: string | null;
}

export interface MatchClock {
  minute?: number | null;
  addedTime?: number | null;
  period?: string | null;
}



export interface Match {
  id: string | number;
  sport: string;

  homeTeam: string;
  awayTeam: string;

  homeTeamLogo?: string | null;
  awayTeamLogo?: string | null;

  status: string;

  startTime: string;
  endTime?: string | null;

  homeScore: number;
  awayScore: number;

  competition?: Competition | null;
  venue?: Venue | null;
  clock?: MatchClock | null;

  createdAt?: string;
}


export interface MatchResponse {
  data: Match[];
}


export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error';


export interface Commentary {
  id: string | number;
  matchId: string | number;
  minute?: number;
  sequence?: number;
  period?: string;
  eventType?: string;
  actor?: string;
  team?: string;
  message: string;
  metadata?: Record<string, unknown>;
  tags?: string[];
  createdAt?: string;
}

export interface CommentaryResponse {
  data: Commentary[];
}

export interface MatchEvent {
  id: string | number;
  matchId: string | number;

  provider?: string | null;
  externalEventId?: string | null;

  type: string;

  minute?: number | null;
  addedTime?: number | null;
  period?: string | null;

  team?: string | null;
  player?: string | null;
  relatedPlayer?: string | null;

  description?: string | null;
  details?: Record<string, unknown> | null;

  occurredAt?: string | null;
  createdAt: string;
}

export interface MatchEventsResponse {
  data: MatchEvent[];
  pagination: {
    limit: number;
    hasMore: boolean;
    nextCursor: number | null;
  };
}

// WebSocket Message Types
export interface WSMessageCommentary {
  type: 'commentary';
  data: Commentary;
}

export interface WSMessageMatchEvent {
  type: 'match_event';
  data: MatchEvent;
}

export interface WSMessageScore {
  type: 'score_update';
  matchId: string | number;
  data: {
    homeScore: number;
    awayScore: number;
  };
}

export interface WSMessageWelcome {
  type: 'welcome';
  message?: string;
}

export interface WSMessagePong {
  type: 'pong';
}

export interface WSMessageError {
  type: 'error';
  code: string;
  message: string;
}

export interface WSMessageSubscribed {
  type: 'subscribed';
  matchId: string | number;
}

export interface WSMessageUnsubscribed {
  type: 'unsubscribed';
  matchId: string | number;
}

export interface WSMessageSubscriptions {
  type: 'subscriptions';
  matchIds: Array<string | number>;
}

export interface WSMessageSubscribedAll {
  type: 'subscribed_all';
}

export interface WSMessageUnsubscribedAll {
  type: 'unsubscribed_all';
}

export type WSMessage =
  | WSMessageCommentary
  | WSMessageMatchEvent
  | WSMessageScore
  | WSMessageWelcome
  | WSMessagePong
  | WSMessageError
  | WSMessageSubscribed
  | WSMessageUnsubscribed
  | WSMessageSubscriptions
  | WSMessageSubscribedAll
  | WSMessageUnsubscribedAll;
