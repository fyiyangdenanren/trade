import request from './request';
import { SymbolInfo, Ticker24h, KlineData, KlineInterval, DepthData, TradeRecord } from '@/types/market';

export async function getSymbols(): Promise<SymbolInfo[]> {
  return request.get('/market/symbols');
}

export async function getKlines(
  symbol: string,
  interval: KlineInterval,
  limit: number = 100,
): Promise<KlineData[]> {
  return request.get('/market/klines', {
    params: { symbol, interval, limit },
  });
}

export async function getDepth(
  symbol: string,
  limit: number = 20,
): Promise<DepthData> {
  return request.get('/market/depth', {
    params: { symbol, limit },
  });
}

export async function getTrades(
  symbol: string,
  limit: number = 50,
): Promise<TradeRecord[]> {
  return request.get('/market/trades', {
    params: { symbol, limit },
  });
}

export async function getTicker24h(
  symbol: string,
): Promise<Ticker24h> {
  return request.get('/market/ticker', {
    params: { symbol },
  });
}

export async function getAllTickers(): Promise<Ticker24h[]> {
  return request.get('/market/ticker/all');
}