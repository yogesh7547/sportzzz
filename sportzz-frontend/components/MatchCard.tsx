
import React, { useEffect, useRef, useState } from 'react';
import { Match } from '../types';

interface MatchCardProps {
  match: Match;
  isActive: boolean;
  onWatch: (id: string | number) => void;
  onUnwatch: (id: string | number) => void;
}

export const MatchCard: React.FC<MatchCardProps> = ({
  match,
  isActive,
  onWatch,
  onUnwatch,
}) => {
  const statusLower = match.status.toLowerCase();

  const isLive = ['live', 'halftime'].includes(statusLower);
  const isFinished = statusLower === 'finished';
  const isUpcoming = statusLower === 'scheduled';

  const [homePulse, setHomePulse] = useState(false);
  const [awayPulse, setAwayPulse] = useState(false);

  const prevScoreRef = useRef({
    home: match.homeScore,
    away: match.awayScore,
  });

  const pulseTimeoutRef = useRef<{
    home?: ReturnType<typeof setTimeout>;
    away?: ReturnType<typeof setTimeout>;
  }>({});

  const actionLabel = (() => {
    if (isLive) {
      return isActive ? 'Watching Live' : 'Watch Live';
    }

    if (isFinished) {
      return isActive ? 'Viewing Recap' : 'View Recap';
    }

    return isActive ? 'Viewing Match' : 'View Match';
  })();

  useEffect(() => {
    const prevScore = prevScoreRef.current;

    const homeChanged = prevScore.home !== match.homeScore;
    const awayChanged = prevScore.away !== match.awayScore;

    if (homeChanged) {
      setHomePulse(true);

      if (pulseTimeoutRef.current.home) {
        clearTimeout(pulseTimeoutRef.current.home);
      }

      pulseTimeoutRef.current.home = setTimeout(() => {
        setHomePulse(false);
      }, 900);
    }

    if (awayChanged) {
      setAwayPulse(true);

      if (pulseTimeoutRef.current.away) {
        clearTimeout(pulseTimeoutRef.current.away);
      }

      pulseTimeoutRef.current.away = setTimeout(() => {
        setAwayPulse(false);
      }, 900);
    }

    prevScoreRef.current = {
      home: match.homeScore,
      away: match.awayScore,
    };

    return () => {
      if (pulseTimeoutRef.current.home) {
        clearTimeout(pulseTimeoutRef.current.home);
      }

      if (pulseTimeoutRef.current.away) {
        clearTimeout(pulseTimeoutRef.current.away);
      }
    };
  }, [match.homeScore, match.awayScore]);

  // Format status
  const displayStatus =
    match.status.charAt(0).toUpperCase() +
    match.status.slice(1).toLowerCase();

  // Format match date and time
  const matchDate = new Date(match.startTime);

  const formattedDate = matchDate.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const formattedTime = matchDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  // Format live match clock
  const clock = match.clock;

  const clockLabel = (() => {
    if (!clock) return null;

    const { minute, addedTime, period } = clock;

    const minuteLabel =
      minute != null
        ? `${minute}'${addedTime != null && addedTime > 0 ? ` +${addedTime}` : ''}`
        : null;

    const periodLabel = period
      ? period
          .replaceAll('_', ' ')
          .replace(/\b\w/g, (char) => char.toUpperCase())
      : null;

    return [minuteLabel, periodLabel].filter(Boolean).join(' · ') || null;
  })();

  const venueLabel = [
    match.venue?.name,
    match.venue?.city,
    match.venue?.country,
  ]
    .filter(Boolean)
    .join(', ');

  const competition = match.competition;

  return (
    <div
      className={`
        relative p-5 rounded-2xl border-2 border-black bg-white transition-all duration-200
        ${
          isActive
            ? 'shadow-hard translate-x-[-2px] translate-y-[-2px] ring-2 ring-brand-yellow ring-offset-2'
            : 'hover:shadow-hard-sm'
        }
      `}
    >
      {/* Header: Sport, Competition & Status */}
      <div className="flex justify-between items-start mb-4 gap-3">
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500 border border-black rounded-full px-2 py-0.5">
            {match.sport}
          </span>

          {competition?.name && (
            <div
              className="text-xs font-semibold text-gray-600 mt-2 truncate"
              title={competition.name}
            >
              {competition.name}
              {competition.country && ` · ${competition.country}`}
            </div>
          )}

          {competition?.season && (
            <div className="text-[10px] text-gray-400 mt-0.5">
              {competition.season}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isLive && (
            <span className="flex h-3 w-3 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border border-black"></span>
            </span>
          )}

          <span
            className={`text-sm font-medium ${
              isLive ? 'text-red-600' : 'text-gray-600'
            }`}
          >
            {displayStatus}
          </span>
        </div>
      </div>

      {/* Teams & Score */}
      <div className="flex flex-col gap-3 mb-6">
        {/* Home Team */}
        <div className="flex justify-between items-center gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {match.homeTeamLogo && (
              <img
                src={match.homeTeamLogo}
                alt={`${match.homeTeam} logo`}
                className="w-8 h-8 object-contain shrink-0"
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            )}

            <span className="font-bold text-lg text-brand-dark line-clamp-1">
              {match.homeTeam}
            </span>
          </div>

          <span
            className={`
              font-bold text-2xl border border-black rounded-lg px-3 py-1 min-w-[3rem] text-center transition-colors shrink-0
              ${homePulse ? 'bg-brand-yellow animate-pulse' : 'bg-gray-100'}
            `}
          >
            {match.homeScore}
          </span>
        </div>

        {/* Away Team */}
        <div className="flex justify-between items-center gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {match.awayTeamLogo && (
              <img
                src={match.awayTeamLogo}
                alt={`${match.awayTeam} logo`}
                className="w-8 h-8 object-contain shrink-0"
                loading="lazy"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            )}

            <span className="font-bold text-lg text-brand-dark line-clamp-1">
              {match.awayTeam}
            </span>
          </div>

          <span
            className={`
              font-bold text-2xl border border-black rounded-lg px-3 py-1 min-w-[3rem] text-center transition-colors shrink-0
              ${awayPulse ? 'bg-brand-yellow animate-pulse' : 'bg-gray-100'}
            `}
          >
            {match.awayScore}
          </span>
        </div>
      </div>

      {/* Additional Match Information */}
      {(isLive || isUpcoming || isFinished || venueLabel) && (
        <div className="mb-4 text-xs text-gray-500 space-y-1">
          {isLive && (
            <div className="font-semibold text-red-600">
              {clockLabel || (isFinished ? 'Finished' : 'Live')}
            </div>
          )}

          {isUpcoming && (
            <div>
              {formattedDate} · {formattedTime}
            </div>
          )}

          {isFinished && (
            <div>
              Finished · {formattedDate}
            </div>
          )}

          {venueLabel && (
            <div className="truncate" title={venueLabel}>
              <span className="font-semibold text-gray-600">Venue:</span>{' '}
              {venueLabel}
            </div>
          )}
        </div>
      )}

      {/* Footer: Action */}
      <div className="flex items-center justify-between mt-auto pt-4 border-t-2 border-gray-100 border-dashed">
        <span className="text-xs text-gray-500 font-medium">
          {isLive
            ? 'Live now'
            : isFinished
              ? formattedDate
              : formattedTime}
        </span>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onWatch(match.id)}
            disabled={isActive}
            className={`
              px-4 py-2 rounded-full font-bold text-sm border-2 border-black transition-all
              ${
                isActive
                  ? 'bg-brand-blue text-black cursor-default opacity-100'
                  : 'bg-brand-yellow text-black hover:bg-yellow-300 active:translate-y-0.5'
              }
            `}
          >
            {actionLabel}
          </button>

          {isActive && (
            <button
              onClick={() => onUnwatch(match.id)}
              className="px-3 py-2 rounded-full font-bold text-xs border-2 border-black bg-white hover:bg-gray-50 transition-all"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
