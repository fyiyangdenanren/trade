/**
 * Mock 数据生成器 — 为 React Native 移动端提供离线可运行的模拟数据
 */
import type { SymbolInfo, Ticker24h, KlineData, DepthData, TradeRecord } from '@/types/market'
import type { OrderInfo, OrderRequest } from '@/types/order'
import type { AssetBalance, AssetFlow } from '@/types/asset'
import type { UserInfo, AuthResponse } from '@/types/auth'

// ============ 工具函数 ============
function randomPrice(base: number, variance = 0.05): string {
  const r = base * (1 + (Math.random() - 0.5) * variance)
  return r.toFixed(2)
}

function randomQty(min = 0.001, max = 10): string {
  return (min + Math.random() * (max - min)).toFixed(4)
}

let klineSeed = 50000
function nextKlinePrice(base: number): number {
  klineSeed = base + (Math.random() - 0.48) * base * 0.02
  return klineSeed
}

// ============ 交易对基础价格 ============
const BASE_PRICES: Record<string, number> = {
  BTCUSDT: 67500, ETHUSDT: 3450, BNBUSDT: 605, SOLUSDT: 145,
  ADAUSDT: 0.45, XRPUSDT: 0.62, DOGEUSDT: 0.12, DOTUSDT: 6.8,
  MATICUSDT: 0.55, SHIBUSDT: 0.000025, TRXUSDT: 0.11, AVAXUSDT: 35,
  LINKUSDT: 14.5, UNIUSDT: 7.8, ATOMUSDT: 8.2, ETCUSDT: 22,
  LTCUSDT: 72, FILUSDT: 4.5, APTUSDT: 8.8, ARBUSDT: 1.2,
}

// ============ 交易对列表 ============
export function mockSymbols(): SymbolInfo[] {
  return Object.entries(BASE_PRICES).map(([symbol, price]) => {
    const baseAsset = symbol.replace('USDT', '')
    const tickSize = price > 1000 ? '0.01' : '0.0001'
    const stepSize = price > 1000 ? '0.00001' : '0.001'
    return {
      symbol,
      baseAsset,
      quoteAsset: 'USDT',
      status: 'TRADING',
      baseAssetPrecision: price > 1000 ? 5 : 3,
      quoteAssetPrecision: price > 1000 ? 2 : 8,
      isSpotTradingAllowed: true,
      isMarginTradingAllowed: true,
      filters: [
        { filterType: 'PRICE_FILTER', minPrice: '0.01', maxPrice: '1000000', tickSize },
        { filterType: 'LOT_SIZE', minQty: '0.00001', maxQty: '9000', stepSize },
        { filterType: 'MIN_NOTIONAL', minNotional: '10', maxPrice: '', minPrice: '', minQty: '', maxQty: '', tickSize: '', stepSize: '' },
      ],
    }
  })
}

// ============ 24h 行情 ============
export function mockTicker(symbol: string): Ticker24h {
  const basePrice = BASE_PRICES[symbol] || 100
  const change = (Math.random() - 0.5) * basePrice * 0.1
  const lastPrice = basePrice + change
  const percent = ((change / basePrice) * 100).toFixed(2)
  const volume = (Math.random() * 50000 + 1000).toFixed(2)
  return {
    symbol,
    priceChange: change.toFixed(basePrice > 1000 ? 2 : 6),
    priceChangePercent: percent,
    weightedAvgPrice: (lastPrice * 0.998).toFixed(2),
    lastPrice: lastPrice.toFixed(basePrice > 1000 ? 2 : 6),
    lastQty: randomQty(0.001, 5),
    openPrice: basePrice.toFixed(basePrice > 1000 ? 2 : 6),
    highPrice: (lastPrice * 1.025).toFixed(basePrice > 1000 ? 2 : 6),
    lowPrice: (lastPrice * 0.975).toFixed(basePrice > 1000 ? 2 : 6),
    volume,
    quoteVolume: (parseFloat(volume) * lastPrice).toFixed(2),
    openTime: Date.now() - 86400000,
    closeTime: Date.now(),
    firstId: 1,
    lastId: Math.floor(Math.random() * 100000),
    count: Math.floor(Math.random() * 100000),
  }
}

export function mockAllTickers(): Ticker24h[] {
  return Object.keys(BASE_PRICES).map((s) => mockTicker(s))
}

// ============ K线数据 ============
export function mockKlines(symbol: string, interval: string, limit = 100): KlineData[] {
  const basePrice = BASE_PRICES[symbol] || 100
  const result: KlineData[] = []
  const intervalMs = getIntervalMs(interval)
  const now = Date.now()
  let price = basePrice * (0.7 + Math.random() * 0.3)

  for (let i = limit - 1; i >= 0; i--) {
    const openTime = now - (i + 1) * intervalMs
    const closeTime = now - i * intervalMs
    const open = price
    const close = nextKlinePrice(price)
    const high = Math.max(open, close) * (1 + Math.random() * 0.02)
    const low = Math.min(open, close) * (1 - Math.random() * 0.02)
    const volume = (Math.random() * 100 + 10).toFixed(2)
    result.push({
      openTime, open: open.toFixed(2), high: high.toFixed(2),
      low: low.toFixed(2), close: close.toFixed(2), volume,
      closeTime, quoteAssetVolume: (parseFloat(volume) * close).toFixed(2),
      trades: Math.floor(Math.random() * 5000),
      takerBuyBaseAssetVolume: (parseFloat(volume) * 0.5).toFixed(2),
      takerBuyQuoteAssetVolume: (parseFloat(volume) * close * 0.5).toFixed(2),
    })
    price = close
  }
  return result
}

function getIntervalMs(interval: string): number {
  const map: Record<string, number> = {
    '1m': 60000, '5m': 300000, '15m': 900000, '30m': 1800000,
    '1h': 3600000, '4h': 14400000, '1d': 86400000, '1w': 604800000, '1M': 2592000000,
  }
  return map[interval] || 3600000
}

// ============ 深度数据 ============
export function mockDepth(symbol: string, limit = 20): DepthData {
  const basePrice = BASE_PRICES[symbol] || 100
  const bids: { price: string; quantity: string }[] = []
  const asks: { price: string; quantity: string }[] = []
  for (let i = 0; i < limit; i++) {
    bids.push({ price: (basePrice * (1 - (i + 1) * 0.0005)).toFixed(2), quantity: (Math.random() * 5 + 0.01).toFixed(4) })
    asks.push({ price: (basePrice * (1 + (i + 1) * 0.0005)).toFixed(2), quantity: (Math.random() * 5 + 0.01).toFixed(4) })
  }
  return { lastUpdateId: Date.now(), bids, asks }
}

// ============ 最近成交 ============
export function mockTrades(symbol: string, limit = 50): TradeRecord[] {
  const basePrice = BASE_PRICES[symbol] || 100
  return Array.from({ length: limit }, (_, i) => ({
    id: Date.now() - i,
    price: randomPrice(basePrice, 0.01),
    qty: randomQty(0.001, 2),
    quoteQty: randomPrice(basePrice, 0.01),
    time: Date.now() - i * 5000,
    isBuyerMaker: Math.random() > 0.5,
  }))
}

// ============ 认证 ============
export function mockLogin(): AuthResponse {
  return {
    token: 'mock_jwt_token_' + Date.now(),
    refreshToken: 'mock_refresh_' + Date.now(),
    expiresIn: 86400,
    userInfo: mockUserProfile(),
  }
}

export function mockUserProfile(): UserInfo {
  return {
    id: 10001,
    username: 'demo_trader',
    email: 'demo@binance-trade.com',
    phone: '138****8888',
    avatarUrl: '',
    status: 1,
    createdAt: '2025-01-15T10:30:00',
    updatedAt: '2026-06-20T08:00:00',
  }
}

// ============ 资产 ============
export function mockBalances(): AssetBalance[] {
  const assets = ['BTC', 'ETH', 'BNB', 'SOL', 'USDT', 'ADA', 'XRP', 'DOGE']
  const prices: Record<string, number> = { BTC: 67500, ETH: 3450, BNB: 605, SOL: 145, USDT: 1, ADA: 0.45, XRP: 0.62, DOGE: 0.12 }
  return assets.map((a) => {
    const total = a === 'USDT' ? (Math.random() * 50000 + 10000) : (Math.random() * 5 + 0.1)
    const locked = total * Math.random() * 0.1
    const free = total - locked
    const usdtVal = total * (prices[a] || 0)
    return {
      asset: a,
      free: free.toFixed(8),
      locked: locked.toFixed(8),
      freeze: '0',
      withdrawing: '0',
      ipoable: '0',
      btcValuation: (usdtVal / 67500).toFixed(8),
      usdtValuation: usdtVal.toFixed(2),
      depositEnabled: true,
      withdrawEnabled: true,
    }
  })
}

export function mockAssetFlow(): { list: AssetFlow[]; total: number } {
  const types: AssetFlow['type'][] = ['DEPOSIT', 'WITHDRAW', 'TRADE_FEE', 'TRANSFER', 'REBATE']
  const assets = ['BTC', 'ETH', 'USDT']
  const list = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1,
    asset: assets[Math.floor(Math.random() * assets.length)],
    type: types[Math.floor(Math.random() * types.length)],
    amount: (Math.random() * 2).toFixed(8),
    balance: (Math.random() * 100).toFixed(8),
    tradeId: Math.random() > 0.5 ? `trade_${i}` : undefined,
    createdAt: new Date(Date.now() - i * 3600000).toISOString(),
    remark: '',
  }))
  return { list, total: 50 }
}

// ============ 订单 ============
let orderIdCounter = 1000

export function mockPlaceOrder(params: OrderRequest): OrderInfo {
  orderIdCounter++
  return {
    orderId: `order_${orderIdCounter}`,
    symbol: params.symbol,
    clientOrderId: params.newClientOrderId || `client_${Date.now()}`,
    price: params.price || '0',
    origQty: params.quantity,
    executedQty: '0',
    cummulativeQuoteQty: '0',
    status: 'NEW',
    type: params.type,
    side: params.side,
    stopPrice: '0',
    icebergQty: '0',
    time: Date.now(),
    updateTime: Date.now(),
    isWorking: true,
    origQuoteOrderQty: '0',
  }
}

export function mockOpenOrders(): OrderInfo[] {
  return [
    {
      orderId: 'order_1001', symbol: 'BTCUSDT', clientOrderId: '', price: '66500.00',
      origQty: '0.0500', executedQty: '0.0100', cummulativeQuoteQty: '665.00',
      status: 'PARTIALLY_FILLED', type: 'LIMIT', side: 'BUY', stopPrice: '0',
      icebergQty: '0', time: Date.now() - 3600000, updateTime: Date.now() - 1800000,
      isWorking: true, origQuoteOrderQty: '0',
    },
    {
      orderId: 'order_1002', symbol: 'ETHUSDT', clientOrderId: '', price: '3500.00',
      origQty: '1.0000', executedQty: '0', cummulativeQuoteQty: '0',
      status: 'NEW', type: 'LIMIT', side: 'SELL', stopPrice: '0',
      icebergQty: '0', time: Date.now() - 7200000, updateTime: Date.now() - 7200000,
      isWorking: true, origQuoteOrderQty: '0',
    },
  ]
}

export function mockOrderHistory(): { list: OrderInfo[]; total: number } {
  const symbols = Object.keys(BASE_PRICES)
  const statuses: OrderInfo['status'][] = ['FILLED', 'CANCELED', 'REJECTED', 'EXPIRED']
  const list = Array.from({ length: 15 }, (_, i) => {
    const symbol = symbols[Math.floor(Math.random() * symbols.length)]
    const basePrice = BASE_PRICES[symbol]
    const side = Math.random() > 0.5 ? 'BUY' : 'SELL'
    const status = statuses[Math.floor(Math.random() * statuses.length)]
    const qty = (Math.random() * 2 + 0.01).toFixed(4)
    return {
      orderId: `order_${2000 + i}`, symbol, clientOrderId: '',
      price: randomPrice(basePrice), origQty: qty,
      executedQty: status === 'FILLED' ? qty : '0',
      cummulativeQuoteQty: status === 'FILLED' ? (parseFloat(randomPrice(basePrice)) * parseFloat(qty)).toFixed(2) : '0',
      status, type: 'LIMIT' as const, side: side as 'BUY' | 'SELL',
      stopPrice: '0', icebergQty: '0',
      time: Date.now() - (i + 1) * 86400000,
      updateTime: Date.now() - i * 43200000,
      isWorking: false, origQuoteOrderQty: '0',
    }
  })
  return { list, total: 50 }
}

export function mockOrderTrades(): { list: import('@/types/order').TradeRecord[]; total: number } {
  const list = Array.from({ length: 10 }, (_, i) => ({
    id: i + 1,
    symbol: 'BTCUSDT',
    orderId: `order_${2000 + i}`,
    price: randomPrice(67500),
    qty: randomQty(0.001, 0.5),
    quoteQty: randomPrice(67500, 0.01),
    commission: (Math.random() * 0.001).toFixed(8),
    commissionAsset: 'BNB',
    time: Date.now() - i * 3600000,
    isBuyer: i % 2 === 0,
    isMaker: i % 2 === 1,
  }))
  return { list, total: 30 }
}