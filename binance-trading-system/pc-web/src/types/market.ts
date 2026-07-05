export interface SymbolInfo {
  symbol: string
  baseAsset: string
  quoteAsset: string
  pricePrecision: number
  quantityPrecision: number
  status: string
  minNotional: string
  minQty: string
  stepSize: string
  tickSize: string
}

export interface Ticker24h {
  symbol: string
  priceChange: string
  priceChangePercent: string
  lastPrice: string
  highPrice: string
  lowPrice: string
  openPrice: string
  volume: string
  quoteVolume: string
  openTime: number
  closeTime: number
  count: number
}

export interface KlineData {
  openTime: number
  open: string
  high: string
  low: string
  close: string
  volume: string
  closeTime: number
  quoteVolume: string
  trades: number
  takerBuyBaseVolume: string
  takerBuyQuoteVolume: string
}

export interface DepthLevel {
  price: string
  quantity: string
}

export interface DepthData {
  lastUpdateId: number
  bids: DepthLevel[]
  asks: DepthLevel[]
}

export interface TradeRecord {
  id: string
  price: string
  quantity: string
  time: number
  isBuyerMaker: boolean
}