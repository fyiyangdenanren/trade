import { useEffect, useCallback, useRef } from 'react';
import { useMarketStore } from '@/stores/marketStore';
import { useWebSocket } from './useWebSocket';
import { KlineInterval, KlineData } from '@/types/market';

interface KlineStreamMessage {
  k: {
    t: number;
    T: number;
    s: string;
    i: string;
    o: string;
    h: string;
    l: string;
    c: string;
    v: string;
    n: number;
    q: string;
    V: string;
    Q: string;
  };
}

export function useKline(interval?: KlineInterval) {
  const store = useMarketStore();
  const { subscribe, unsubscribe, connect, isConnected } = useWebSocket();
  const streamRef = useRef<string>('');

  const currentSymbol = store.currentSymbol;
  const currentInterval = interval || store.klineInterval;

  const klineStreamName = `${currentSymbol.toLowerCase()}@kline_${currentInterval}`;

  const handleKlineMessage = useCallback(
    (data: KlineStreamMessage) => {
      const k = data.k;
      const kline: KlineData = {
        openTime: k.t,
        closeTime: k.T,
        open: k.o,
        high: k.h,
        low: k.l,
        close: k.c,
        volume: k.v,
        quoteAssetVolume: k.q,
        trades: k.n,
        takerBuyBaseAssetVolume: k.V,
        takerBuyQuoteAssetVolume: k.Q,
      };
      store.updateKlineFromWs(kline);
    },
    [store],
  );

  // Fetch initial kline data via REST API
  useEffect(() => {
    store.fetchKlines();
  }, [currentSymbol, currentInterval]);

  // Subscribe to WebSocket kline stream
  useEffect(() => {
    if (!isConnected) {
      connect();
    }

    if (streamRef.current) {
      unsubscribe(streamRef.current);
    }

    streamRef.current = klineStreamName;
    subscribe(klineStreamName, handleKlineMessage as (data: Record<string, unknown>) => void);

    return () => {
      if (streamRef.current) {
        unsubscribe(streamRef.current);
      }
    };
  }, [klineStreamName, isConnected]);

  const setInterval = useCallback(
    (interval: KlineInterval) => {
      store.setKlineInterval(interval);
    },
    [store],
  );

  return {
    klineData: store.klineData,
    isLoading: store.isLoadingKlines,
    interval: currentInterval,
    setInterval,
    fetchKlines: store.fetchKlines,
  };
}