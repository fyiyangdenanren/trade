import request from './request'
import type { SymbolInfo, Ticker24h, KlineData, DepthData, TradeRecord } from '@/types/market'

export function getSymbols(): Promise<SymbolInfo[]> {
  return request.get('/api/market/symbols')
}

export function getTickers(): Promise<Ticker24h[]> {
  return request.get('/api/market/tickers')
}

export function getKlines(
  symbol: string,
  interval: string,
  limit = 500
): Promise<KlineData[]> {
  return request.get('/api/market/klines', {
    params: { symbol, interval, limit },
  })
}

export function getDepth(
  symbol: string,
  limit = 100
): Promise<DepthData> {
  return request.get('/api/market/depth', {
    params: { symbol, limit },
  })
}

export function getTrades(
  symbol: string,
  limit = 100
): Promise<TradeRecord[]> {
  return request.get('/api/market/trades', {
    params: { symbol, limit },
  })
}