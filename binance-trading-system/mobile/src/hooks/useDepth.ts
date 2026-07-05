import { useEffect, useCallback, useRef } from 'react';
import { useMarketStore } from '@/stores/marketStore';
import { useWebSocket } from './useWebSocket';
import { DepthLevel } from '@/types/market';

interface DepthStreamMessage {
  lastUpdateId: number;
  bids: [string, string][];
  asks: [string, string][];
}

export function useDepth() {
  const store = useMarketStore();
  const { subscribe, unsubscribe, connect, isConnected } = useWebSocket();
  const streamRef = useRef<string>('');

  const symbol = store.currentSymbol;
  const streamName = `${symbol.toLowerCase()}@depth@100ms`;

  const handleDepthMessage = useCallback(
    (data: DepthStreamMessage) => {
      const bids: DepthLevel[] = (data.bids || []).map(
        ([price, quantity]: [string, string]) => ({
          price,
          quantity,
        }),
      );
      const asks: DepthLevel[] = (data.asks || []).map(
        ([price, quantity]: [string, string]) => ({
          price,
          quantity,
        }),
      );

      store.updateDepthFromWs({
        lastUpdateId: data.lastUpdateId,
        bids,
        asks,
      });
    },
    [store],
  );

  // Fetch initial depth via REST API
  useEffect(() => {
    store.fetchDepth();
  }, [symbol]);

  // Subscribe to WebSocket depth stream
  useEffect(() => {
    if (!isConnected) {
      connect();
    }

    if (streamRef.current) {
      unsubscribe(streamRef.current);
    }

    streamRef.current = streamName;
    subscribe(
      streamName,
      handleDepthMessage as (data: Record<string, unknown>) => void,
    );

    return () => {
      if (streamRef.current) {
        unsubscribe(streamRef.current);
      }
    };
  }, [streamName, isConnected]);

  return {
    depthData: store.depthData,
    isLoading: store.isLoadingDepth,
    fetchDepth: store.fetchDepth,
  };
}