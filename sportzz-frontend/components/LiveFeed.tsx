
import React, { useState } from 'react';
import { Commentary, MatchEvent } from '../types';

interface LiveFeedProps {
  messages: Commentary[];
  events: MatchEvent[];
  isActive: boolean;
  isLoading?: boolean;
  isEventsLoading?: boolean;
}

type FeedTab = 'events' | 'commentary';

const formatEventType = (type: string) =>
  type.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());

const getEventIcon = (type: string) => {
  const normalized = type.toLowerCase();

  if (normalized.includes('goal')) return '⚽';
  if (normalized.includes('yellow')) return '🟨';
  if (normalized.includes('red')) return '🟥';
  if (normalized.includes('substitution')) return '🔄';
  if (normalized.includes('half')) return '⏱️';
  if (normalized.includes('penalty')) return '⚽';

  return '📌';
};

const getEventMinute = (event: MatchEvent) => {
  if (event.minute == null) return null;

  return event.addedTime != null
    ? `${event.minute}+${event.addedTime}'`
    : `${event.minute}'`;
};

const formatTime = (value?: string | null) => {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const LiveFeed: React.FC<LiveFeedProps> = ({
  messages,
  events,
  isActive,
  isLoading,
  isEventsLoading,
}) => {
  const [activeTab, setActiveTab] = useState<FeedTab>('events');

  if (!isActive) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-gray-50 border-2 border-black rounded-2xl border-dashed">
        <div className="w-16 h-16 bg-brand-yellow rounded-full border-2 border-black flex items-center justify-center mb-4">
          <span className="text-3xl">⚽</span>
        </div>
        <h3 className="font-bold text-xl mb-2">No Match Selected</h3>
        <p className="text-gray-500 max-w-xs">
          Select a match to follow its events and commentary.
        </p>
      </div>
    );
  }

  const loading = activeTab === 'events' ? isEventsLoading : isLoading;
  const isEmpty = activeTab === 'events'
    ? events.length === 0
    : messages.length === 0;

  return (
    <div className="flex flex-col h-full bg-white border-2 border-black rounded-2xl overflow-hidden shadow-hard">
      {/* Header */}
      <div className="p-4 bg-brand-blue border-b-2 border-black">
        <div className="flex justify-between items-center mb-3">
          <h3 className="font-bold text-lg">Match Center</h3>
          <span className="text-xs bg-white px-2 py-0.5 border border-black rounded-md font-medium">
            Real-time
          </span>
        </div>

        {/* Tabs */}
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('events')}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-bold border-2 border-black transition-colors ${
              activeTab === 'events'
                ? 'bg-brand-yellow'
                : 'bg-white hover:bg-gray-100'
            }`}
          >
            Events ({events.length})
          </button>

          <button
            onClick={() => setActiveTab('commentary')}
            className={`flex-1 px-3 py-2 rounded-lg text-sm font-bold border-2 border-black transition-colors ${
              activeTab === 'commentary'
                ? 'bg-brand-yellow'
                : 'bg-white hover:bg-gray-100'
            }`}
          >
            Commentary ({messages.length})
          </button>
        </div>
      </div>

      {/* Feed content */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {loading ? (
          <div className="text-center py-10 text-gray-400">
            Loading {activeTab === 'events' ? 'match events' : 'commentary'}...
          </div>
        ) : isEmpty ? (
          <div className="text-center py-10 text-gray-400">
            <p className="font-semibold">
              {activeTab === 'events'
                ? 'No match events yet'
                : 'No commentary yet'}
            </p>
            <p className="text-sm mt-1">
              Updates will appear here when available.
            </p>
          </div>
        ) : activeTab === 'events' ? (
          <div className="space-y-4">
            {events.map((event) => {
              const minute = getEventMinute(event);
              const timestamp = formatTime(
                event.occurredAt ?? event.createdAt
              );

              return (
                <div
                  key={event.id}
                  className="flex gap-3 animate-in fade-in duration-300"
                >
                  <div className="flex flex-col items-center">
                    <div className="w-9 h-9 shrink-0 rounded-full border-2 border-black bg-brand-yellow flex items-center justify-center">
                      <span>{getEventIcon(event.type)}</span>
                    </div>
                    <div className="w-0.5 flex-1 bg-gray-200 mt-2" />
                  </div>

                  <div className="flex-1 min-w-0 pb-4">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="text-xs font-bold uppercase tracking-wide">
                        {formatEventType(event.type)}
                      </span>

                      {minute && (
                        <span className="text-xs font-bold bg-gray-100 border border-gray-300 px-2 py-0.5 rounded-full">
                          {minute}
                        </span>
                      )}

                      {event.period && (
                        <span className="text-xs text-gray-500">
                          {event.period}
                        </span>
                      )}
                    </div>

                    {(event.player || event.team) && (
                      <p className="text-xs font-semibold text-gray-600 mb-2">
                        {event.player || 'Unknown player'}
                        {event.team ? ` · ${event.team}` : ''}
                      </p>
                    )}

                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                      <p className="text-sm font-medium text-gray-800">
                        {event.description || formatEventType(event.type)}
                      </p>

                      {event.relatedPlayer && (
                        <p className="text-xs text-gray-500 mt-2">
                          Related player: {event.relatedPlayer}
                        </p>
                      )}
                    </div>

                    {timestamp && (
                      <p className="text-[11px] text-gray-400 mt-2">
                        {timestamp}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => {
              const timestamp = formatTime(msg.createdAt);
              const minute = msg.minute != null ? `${msg.minute}'` : null;

              return (
                <div
                  key={msg.id}
                  className="flex gap-3 animate-in fade-in duration-300"
                >
                  <div className="flex flex-col items-center">
                    <div className="w-2 h-2 rounded-full bg-brand-yellow border border-black mt-1" />
                    <div className="w-0.5 flex-1 bg-gray-200 mt-1" />
                  </div>

                  <div className="flex-1 pb-3 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-2">
                      {timestamp && <span>{timestamp}</span>}

                      {minute && (
                        <span className="px-2 py-0.5 bg-gray-100 border border-gray-200 rounded-full font-semibold">
                          {minute}
                        </span>
                      )}

                      {msg.period && (
                        <span className="px-2 py-0.5 bg-gray-100 border border-gray-200 rounded-full">
                          {msg.period}
                        </span>
                      )}

                      {msg.eventType && (
                        <span className="px-2 py-0.5 bg-brand-yellow border border-black rounded-full font-semibold uppercase text-[10px]">
                          {msg.eventType}
                        </span>
                      )}
                    </div>

                    {(msg.actor || msg.team) && (
                      <p className="text-xs font-semibold text-gray-700 mb-2">
                        {msg.actor || 'Unknown'}
                        {msg.team ? ` · ${msg.team}` : ''}
                      </p>
                    )}

                    <p className="text-sm font-medium text-gray-800 leading-relaxed bg-gray-50 p-3 rounded-xl rounded-tl-none border border-gray-200">
                      {msg.message}
                    </p>

                    {msg.tags && msg.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {msg.tags.map((tag) => (
                          <span
                            key={`${msg.id}-${tag}`}
                            className="text-[10px] uppercase tracking-wide text-gray-500 bg-white border border-gray-200 px-2 py-0.5 rounded-full"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
