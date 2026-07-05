import { useRef, useEffect, useCallback, useState } from 'react';
import { WS_URL, MOCK_MODE } from '@/utils/constants';

type MessageHandler = (data: Record<string, unknown>) => void;

interface WebSocketState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
}

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef<Map<string, MessageHandler>>(new Map());
  const subscriptionsRef = useRef<Set<string>>(new Set());
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartbeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const reconnectAttemptRef = useRef(0);
  const maxReconnectAttempts = 10;
  const baseDelay = 1000;

  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    isConnecting: false,
    error: null,
  });

  const clearTimers = useCallback(() => {
    if (reconnectTimerRef.current) {
      clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
  }, []);

  const startHeartbeat = useCallback(() => {
    if (heartbeatTimerRef.current) {
      clearInterval(heartbeatTimerRef.current);
    }
    heartbeatTimerRef.current = setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ method: 'ping' }));
      }
    }, 30000);
  }, []);

  const connect = useCallback(() => {
    // Mock 模式下不连接 WebSocket
    if (MOCK_MODE) return;

    if (
      wsRef.current?.readyState === WebSocket.OPEN ||
      wsRef.current?.readyState === WebSocket.CONNECTING
    ) {
      return;
    }

    setState((prev) => ({ ...prev, isConnecting: true, error: null }));

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        reconnectAttemptRef.current = 0;
        setState({ isConnected: true, isConnecting: false, error: null });
        startHeartbeat();

        // Resubscribe to all streams
        subscriptionsRef.current.forEach((stream) => {
          ws.send(
            JSON.stringify({
              method: 'SUBSCRIBE',
              params: [stream],
              id: Date.now(),
            }),
          );
        });
      };

      ws.onmessage = (event: MessageEvent) => {
        try {
          const data = JSON.parse(event.data as string);
          if (data.ping) {
            ws.send(JSON.stringify({ pong: data.ping }));
            return;
          }

          // Dispatch to specific stream handlers
          if (data.stream) {
            const handler = handlersRef.current.get(data.stream);
            if (handler) {
              handler(data.data);
            }
          } else {
            // Non-stream messages
            handlersRef.current.forEach((handler) => {
              handler(data);
            });
          }
        } catch {
          // Ignore parse errors
        }
      };

      ws.onerror = () => {
        setState((prev) => ({
          ...prev,
          error: 'WebSocket connection error',
        }));
      };

      ws.onclose = () => {
        setState({ isConnected: false, isConnecting: false, error: null });
        clearTimers();

        // Auto-reconnect with exponential backoff
        if (reconnectAttemptRef.current < maxReconnectAttempts) {
          const delay = Math.min(
            baseDelay * Math.pow(2, reconnectAttemptRef.current),
            30000,
          );
          reconnectAttemptRef.current += 1;
          reconnectTimerRef.current = setTimeout(() => {
            connect();
          }, delay);
        }
      };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to create WebSocket';
      setState({ isConnected: false, isConnecting: false, error: message });
    }
  }, [clearTimers, startHeartbeat]);

  const disconnect = useCallback(() => {
    clearTimers();
    reconnectAttemptRef.current = maxReconnectAttempts; // Prevent reconnect
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setState({ isConnected: false, isConnecting: false, error: null });
  }, [clearTimers]);

  const subscribe = useCallback(
    (stream: string, handler: MessageHandler) => {
      subscriptionsRef.current.add(stream);
      handlersRef.current.set(stream, handler);

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            method: 'SUBSCRIBE',
            params: [stream],
            id: Date.now(),
          }),
        );
      }
    },
    [],
  );

  const unsubscribe = useCallback(
    (stream: string) => {
      subscriptionsRef.current.delete(stream);
      handlersRef.current.delete(stream);

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            method: 'UNSUBSCRIBE',
            params: [stream],
            id: Date.now(),
          }),
        );
      }
    },
    [],
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearTimers();
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [clearTimers]);

  return {
    ...state,
    connect,
    disconnect,
    subscribe,
    unsubscribe,
  };
}