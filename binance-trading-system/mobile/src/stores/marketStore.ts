import { create } from 'zustand';
import {
  SymbolInfo,
  Ticker24h,
  KlineData,
  KlineInterval,
  DepthData,
  TradeRecord,
} from '@/types/market';
import { DEFAULT_SYMBOL } from '@/utils/constants';
import * as marketApi from '@/api/market';

interface MarketState {
  currentSymbol: string;
  symbols: SymbolInfo[];
  tickerMap: Record<string, Ticker24h>;
  klineData: KlineData[];
  klineInterval: KlineInterval;
  depthData: DepthData | null;
  recentTrades: TradeRecord[];
  isLoadingSymbols: boolean;
  isLoadingKlines: boolean;
  isLoadingDepth: boolean;
  error: string | null;

  setSymbol: (symbol: string) => void;
  setKlineInterval: (interval: KlineInterval) => void;
  fetchSymbols: () => Promise<void>;
  fetchAllTickers: () => Promise<void>;
  fetchKlines: () => Promise<void>;
  fetchDepth: () => Promise<void>;
  fetchRecentTrades: () => Promise<void>;
  updateTicker: (ticker: Ticker24h) => void;
  updateKlineFromWs: (kline: KlineData) => void;
  updateDepthFromWs: (depth: Partial<DepthData>) => void;
  updateTradeFromWs: (trade: TradeRecord) => void;
}

export const useMarketStore = create<MarketState>((set, get) => ({
  currentSymbol: DEFAULT_SYMBOL,
  symbols: [],
  tickerMap: {},
  klineData: [],
  klineInterval: '15m',
  depthData: null,
  recentTrades: [],
  isLoadingSymbols: false,
  isLoadingKlines: false,
  isLoadingDepth: false,
  error: null,

  setSymbol: (symbol: string) => {
    set({ currentSymbol: symbol, klineData: [], depthData: null, recentTrades: [] });
  },

  setKlineInterval: (interval: KlineInterval) => {
    set({ klineInterval: interval, klineData: [] });
  },

  fetchSymbols: async () => {
    set({ isLoadingSymbols: true });
    try {
      const symbols = await marketApi.getSymbols();
      set({ symbols, isLoadingSymbols: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch symbols';
      set({ isLoadingSymbols: false, error: message });
    }
  },

  fetchAllTickers: async () => {
    try {
      const tickers = await marketApi.getAllTickers();
      const tickerMap: Record<string, Ticker24h> = {};
      tickers.forEach((t) => {
        tickerMap[t.symbol] = t;
      });
      set({ tickerMap });
    } catch {
      // Silently fail for ticker updates
    }
  },

  fetchKlines: async () => {
    const { currentSymbol, klineInterval } = get();
    set({ isLoadingKlines: true });
    try {
      const klines = await marketApi.getKlines(currentSymbol, klineInterval);
      set({ klineData: klines, isLoadingKlines: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch klines';
      set({ isLoadingKlines: false, error: message });
    }
  },

  fetchDepth: async () => {
    const { currentSymbol } = get();
    set({ isLoadingDepth: true });
    try {
      const depth = await marketApi.getDepth(currentSymbol);
      set({ depthData: depth, isLoadingDepth: false });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to fetch depth';
      set({ isLoadingDepth: false, error: message });
    }
  },

  fetchRecentTrades: async () => {
    const { currentSymbol } = get();
    try {
      const trades = await marketApi.getTrades(currentSymbol);
      set({ recentTrades: trades });
    } catch {
      // Silently fail
    }
  },

  updateTicker: (ticker: Ticker24h) => {
    const { tickerMap } = get();
    set({
      tickerMap: { ...tickerMap, [ticker.symbol]: ticker },
    });
  },

  updateKlineFromWs: (kline: KlineData) => {
    const { klineData } = get();
    if (klineData.length === 0) {
      set({ klineData: [kline] });
      return;
    }
    const lastCandle = klineData[klineData.length - 1];
    const newData = [...klineData];
    if (lastCandle.openTime === kline.openTime) {
      newData[newData.length - 1] = kline;
    } else {
      newData.push(kline);
      if (newData.length > 200) {
        newData.shift();
      }
    }
    set({ klineData: newData });
  },

  updateDepthFromWs: (depth: Partial<DepthData>) => {
    const { depthData } = get();
    if (!depthData) {
      if (depth.bids && depth.asks) {
        set({ depthData: depth as DepthData });
      }
      return;
    }
    const updated = { ...depthData };
    if (depth.bids) {
      updated.bids = mergeDepthLevels(updated.bids, depth.bids, 'bids');
    }
    if (depth.asks) {
      updated.asks = mergeDepthLevels(updated.asks, depth.asks, 'asks');
    }
    if (depth.lastUpdateId) {
      updated.lastUpdateId = depth.lastUpdateId;
    }
    set({ depthData: updated });
  },

  updateTradeFromWs: (trade: TradeRecord) => {
    const { recentTrades } = get();
    const updated = [trade, ...recentTrades];
    if (updated.length > 100) {
      updated.pop();
    }
    set({ recentTrades: updated });
  },
}));

function mergeDepthLevels(
  current: { price: string; quantity: string }[],
  updates: { price: string; quantity: string }[],
  side: 'bids' | 'asks',
): { price: string; quantity: string }[] {
  const map = new Map(current.map((l) => [l.price, l]));
  updates.forEach((level) => {
    const qty = parseFloat(level.quantity);
    if (qty === 0) {
      map.delete(level.price);
    } else {
      map.set(level.price, level);
    }
  });
  const sorted = Array.from(map.values()).sort((a, b) => {
    const diff = parseFloat(b.price) - parseFloat(a.price);
    return side === 'bids' ? diff : -diff;
  });
  return sorted.slice(0, 30);
}