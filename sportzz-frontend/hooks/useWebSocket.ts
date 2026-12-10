import { useState, useEffect, useRef, useCallback } from 'react';
import { WS_BASE_URL, INITIAL_RECONNECT_DELAY, MAX_RECONNECT_DELAY } from '../constants';
import { ConnectionStatus, WSMessage } from '../types';

interface UseWebSocketReturn {
  status: ConnectionStatus;
  connectGlobal: () => void;
  subscribeMatch: (matchId: string | number) => void;
  unsubscribeMatch: (matchId: string | number) => void;
  disconnect: () => void;
}

export const useWebSocket = (
  onMessage: (msg: WSMessage) => void
): UseWebSocketReturn => {
  const [status, setStatus] = useState<ConnectionStatus>('disconnected');

  const ws = useRef<WebSocket | null>(null);
  const reconnectTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reconnectAttempts = useRef(0);
  const shouldReconnectRef = useRef(true);
  const subscribedMatchIdsRef = useRef(new Set<string>());

  const normalizeId = (matchId: string | number) => String(matchId);

  const sendMessage = useCallback((message: WSMessage | Record<string, unknown>) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
    }
  }, []);

  // Core connect function
  const initConnection = useCallback(() => {
    // Clear any pending reconnect timer
    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
      reconnectTimeout.current = null;
    }

    // Close the previous socket without allowing it to reconnect
    const previousSocket = ws.current;

    if (previousSocket) {
      ws.current = null;
      previousSocket.onclose = null;
      previousSocket.close();
    }

    setStatus(
      reconnectAttempts.current > 0 ? "reconnecting" : "connecting"
    );

    const socketUrl = `${WS_BASE_URL}?all=1`;

    try {
      const socket = new WebSocket(socketUrl);
      ws.current = socket;

      socket.onopen = () => {
        // Ignore events from stale sockets
        if (ws.current !== socket) return;

        setStatus("connected");
        reconnectAttempts.current = 0;

        subscribedMatchIdsRef.current.forEach((matchId) => {
          socket.send(
            JSON.stringify({
              type: "subscribe",
              matchId: Number(matchId),
            })
          );
        });

        console.log("[WebSocket] Connected successfully");
      };

      socket.onmessage = (event) => {
        if (ws.current !== socket) return;

        try {
          const data = JSON.parse(event.data);
          onMessage(data);
        } catch (error) {
          console.error("[WebSocket] Failed to parse message:", error);
        }
      };

      socket.onerror = () => {
        if (ws.current !== socket) return;

        console.warn("[WebSocket] Connection error occurred");
      };

      socket.onclose = (event) => {
        // Ignore close events from old sockets
        if (ws.current !== socket) return;

        ws.current = null;
        setStatus("disconnected");

        if (!shouldReconnectRef.current) return;

        const delay = Math.min(
          INITIAL_RECONNECT_DELAY * 2 ** reconnectAttempts.current,
          MAX_RECONNECT_DELAY
        );

        console.log(
          `[WebSocket] Disconnected (Code: ${event.code}). Reconnecting in ${delay}ms...`
        );

        reconnectTimeout.current = setTimeout(() => {
          reconnectTimeout.current = null;

          if (!shouldReconnectRef.current || ws.current) return;

          reconnectAttempts.current += 1;
          initConnection();
        }, delay);
      };
    } catch (error) {
      console.error("[WebSocket] Connection creation failed:", error);
      setStatus("error");
    }
  }, [onMessage]);

  // Public connect method
  const connectGlobal = useCallback(() => {
  shouldReconnectRef.current = true;

  if (reconnectTimeout.current) {
    clearTimeout(reconnectTimeout.current);
    reconnectTimeout.current = null;
  }

  if (
    ws.current &&
    (
      ws.current.readyState === WebSocket.OPEN ||
      ws.current.readyState === WebSocket.CONNECTING ||
      ws.current.readyState === WebSocket.CLOSING
    )
  ) {
    return;
  }

  initConnection();
}, [initConnection]);

  const subscribeMatch = useCallback((matchId: string | number) => {
    const normalized = normalizeId(matchId);
    const numericId = Number(matchId);

    if (!Number.isInteger(numericId)) {
      console.error("[WebSocket] Invalid match ID:", matchId);
      return;
    }

    subscribedMatchIdsRef.current.add(normalized);
    sendMessage({ type: "subscribe", matchId: numericId });
  }, [sendMessage]);

  const unsubscribeMatch = useCallback((matchId: string | number) => {
    const normalized = normalizeId(matchId);
    const numericId = Number(matchId);

    if (!Number.isInteger(numericId)) {
      console.error("[WebSocket] Invalid match ID:", matchId);
      return;
    }

    subscribedMatchIdsRef.current.delete(normalized);
    sendMessage({ type: "unsubscribe", matchId: numericId });
  }, [sendMessage]);

  // Public disconnect method
  const disconnect = useCallback(() => {
  shouldReconnectRef.current = false;

  if (reconnectTimeout.current) {
    clearTimeout(reconnectTimeout.current);
    reconnectTimeout.current = null;
  }

  const socket = ws.current;
  ws.current = null;

  if (socket) {
    socket.onclose = null;
    socket.close();
  }

  setStatus("disconnected");
}, []);

  // Cleanup on unmount
  useEffect(() => {
  return () => {
    shouldReconnectRef.current = false;

    if (reconnectTimeout.current) {
      clearTimeout(reconnectTimeout.current);
      reconnectTimeout.current = null;
    }

    const socket = ws.current;
    ws.current = null;

    if (socket) {
      socket.onclose = null;
      socket.close();
    }
  };
}, []);

  return { status, connectGlobal, subscribeMatch, unsubscribeMatch, disconnect };
};
