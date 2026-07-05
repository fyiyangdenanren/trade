/**
 * Mock 数据生成器 — 为 PC Web 端提供离线可运行的模拟数据
 */
import type { SymbolInfo, Ticker24h, KlineData, DepthData, TradeRecord } from '@/types/market'
import type { OrderInfo } from '@/types/order'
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
    const isUSDT = symbol.endsWith('USDT')
    const baseAsset = isUSDT ? symbol.replace('USDT', '') : symbol
    return {
      symbol,
      baseAsset,
      quoteAsset: 'USDT',
      pricePrecision: price > 1000 ? 2 : price > 1 ? 4 : 8,
      quantityPrecision: price > 1000 ? 5 : 3,
      status: 'TRADING',
      minNotional: '10',
      minQty: price > 1000 ? '0.00001' : '0.1',
      stepSize: price > 1000 ? '0.00001' : '0.001',
      tickSize: price > 1000 ? '0.01' : '0.0001',
    }
  })
}

// ============ 24h 行情 ============
export function mockTickers(): Ticker24h[] {
  return Object.entries(BASE_PRICES).map(([symbol, basePrice]) => {
    const change = (Math.random() - 0.5) * basePrice * 0.1
    const lastPrice = basePrice + change
    const percent = ((change / basePrice) * 100).toFixed(2)
    const volume = (Math.random() * 50000 + 1000).toFixed(2)
    const high = (lastPrice * (1 + Math.random() * 0.03)).toFixed(basePrice > 1000 ? 2 : 6)
    const low = (lastPrice * (1 - Math.random() * 0.03)).toFixed(basePrice > 1000 ? 2 : 6)
    return {
      symbol,
      priceChange: change.toFixed(basePrice > 1000 ? 2 : 6),
      priceChangePercent: percent,
      lastPrice: lastPrice.toFixed(basePrice > 1000 ? 2 : 6),
      highPrice: high,
      lowPrice: low,
      openPrice: basePrice.toFixed(basePrice > 1000 ? 2 : 6),
      volume,
      quoteVolume: (parseFloat(volume) * lastPrice).toFixed(2),
      openTime: Date.now() - 86400000,
      closeTime: Date.now(),
      count: Math.floor(Math.random() * 100000),
    }
  })
}

// ============ K线数据 ============
export function mockKlines(symbol: string, interval: string, limit = 500): KlineData[] {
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
    const quoteVolume = (parseFloat(volume) * close).toFixed(2)
    result.push({
      openTime,
      open: open.toFixed(2),
      high: high.toFixed(2),
      low: low.toFixed(2),
      close: close.toFixed(2),
      volume,
      closeTime,
      quoteVolume,
      trades: Math.floor(Math.random() * 5000),
      takerBuyBaseVolume: (parseFloat(volume) * 0.5).toFixed(2),
      takerBuyQuoteVolume: (parseFloat(quoteVolume) * 0.5).toFixed(2),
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
export function mockDepth(symbol: string, limit = 100): DepthData {
  const basePrice = BASE_PRICES[symbol] || 100
  const bids: { price: string; quantity: string }[] = []
  const asks: { price: string; quantity: string }[] = []

  for (let i = 0; i < limit; i++) {
    const bidPrice = basePrice * (1 - (i + 1) * 0.0005)
    const askPrice = basePrice * (1 + (i + 1) * 0.0005)
    bids.push({
      price: bidPrice.toFixed(2),
      quantity: (Math.random() * 5 + 0.01).toFixed(4),
    })
    asks.push({
      price: askPrice.toFixed(2),
      quantity: (Math.random() * 5 + 0.01).toFixed(4),
    })
  }
  return { lastUpdateId: Date.now(), bids, asks }
}

// ============ 最近成交 ============
export function mockTrades(symbol: string, limit = 100): TradeRecord[] {
  const basePrice = BASE_PRICES[symbol] || 100
  const result: TradeRecord[] = []
  for (let i = 0; i < limit; i++) {
    result.push({
      id: `trade_${Date.now()}_${i}`,
      price: randomPrice(basePrice, 0.01),
      quantity: randomQty(0.001, 2),
      time: Date.now() - i * 5000,
      isBuyerMaker: Math.random() > 0.5,
    })
  }
  return result
}

// ============ 认证 ============
export function mockLogin(): AuthResponse {
  return {
    token: 'mock_jwt_token_' + Date.now(),
    userInfo: mockUserProfile(),
  }
}

export function mockUserProfile(): UserInfo {
  return {
    id: 10001,
    username: 'demo_trader',
    email: 'demo@binance-trade.com',
    phone: '138****8888',
    avatar: '',
    status: 1,
    createTime: '2025-01-15T10:30:00',
  }
}

// ============ 资产 ============
export function mockBalances(): AssetBalance[] {
  const currencies = ['BTC', 'ETH', 'BNB', 'SOL', 'USDT', 'ADA', 'XRP', 'DOGE']
  const prices: Record<string, number> = {
    BTC: 67500, ETH: 3450, BNB: 605, SOL: 145, USDT: 1, ADA: 0.45, XRP: 0.62, DOGE: 0.12,
  }
  return currencies.map((c) => {
    const total = c === 'USDT' ? (Math.random() * 50000 + 10000) : (Math.random() * 5 + 0.1)
    const frozen = total * Math.random() * 0.1
    const available = total - frozen
    const usdtValue = total * (prices[c] || 0)
    return {
      currency: c,
      available: available.toFixed(8),
      frozen: frozen.toFixed(8),
      total: total.toFixed(8),
      btcValue: (usdtValue / 67500).toFixed(8),
      usdtValue: usdtValue.toFixed(2),
    }
  })
}

export function mockAssetFlow(): AssetFlow[] {
  const types = ['DEPOSIT', 'WITHDRAW', 'TRADE_FEE', 'TRANSFER']
  const currencies = ['BTC', 'ETH', 'USDT']
  return Array.from({ length: 20 }, (_, i) => ({
    id: `flow_${i}`,
    currency: currencies[Math.floor(Math.random() * currencies.length)],
    amount: (Math.random() * 2).toFixed(8),
    type: types[Math.floor(Math.random() * types.length)],
    status: 'COMPLETED',
    fromAddress: '0x' + Math.random().toString(16).slice(2, 42),
    toAddress: '0x' + Math.random().toString(16).slice(2, 42),
    txId: '0x' + Math.random().toString(16).slice(2, 66),
    fee: (Math.random() * 0.01).toFixed(8),
    createTime: Date.now() - i * 3600000,
    remark: '',
  }))
}

// ============ 订单 ============
let orderIdCounter = 1000

export function mockPlaceOrder(params: { symbol: string; side: string; type: string; price?: string; quantity: string }): OrderInfo {
  orderIdCounter++
  const basePrice = BASE_PRICES[params.symbol] || 100
  const price = params.type === 'MARKET' ? basePrice.toFixed(2) : (params.price || basePrice.toFixed(2))
  return {
    orderId: `order_${orderIdCounter}`,
    symbol: params.symbol,
    side: params.side as 'BUY' | 'SELL',
    type: params.type as 'LIMIT' | 'MARKET',
    price,
    origQty: params.quantity,
    executedQty: '0',
    cummulativeQuoteQty: '0',
    status: 'NEW',
    timeInForce: 'GTC',
    clientOrderId: `client_${Date.now()}`,
    transactTime: Date.now(),
    createTime: Date.now(),
    updateTime: Date.now(),
  }
}

export function mockOpenOrders(): OrderInfo[] {
  return [
    {
      orderId: 'order_1001', symbol: 'BTCUSDT', side: 'BUY', type: 'LIMIT',
      price: '66500.00', origQty: '0.0500', executedQty: '0.0100',
      cummulativeQuoteQty: '665.00', status: 'PARTIALLY_FILLED', timeInForce: 'GTC',
      clientOrderId: '', transactTime: Date.now() - 3600000,
      createTime: Date.now() - 3600000, updateTime: Date.now() - 1800000,
    },
    {
      orderId: 'order_1002', symbol: 'ETHUSDT', side: 'SELL', type: 'LIMIT',
      price: '3500.00', origQty: '1.0000', executedQty: '0',
      cummulativeQuoteQty: '0', status: 'NEW', timeInForce: 'GTC',
      clientOrderId: '', transactTime: Date.now() - 7200000,
      createTime: Date.now() - 7200000, updateTime: Date.now() - 7200000,
    },
    {
      orderId: 'order_1003', symbol: 'SOLUSDT', side: 'BUY', type: 'MARKET',
      price: '145.00', origQty: '10.0000', executedQty: '10.0000',
      cummulativeQuoteQty: '1450.00', status: 'FILLED', timeInForce: 'IOC',
      clientOrderId: '', transactTime: Date.now() - 1800000,
      createTime: Date.now() - 1800000, updateTime: Date.now() - 1800000,
    },
  ]
}

export function mockOrderHistory(): OrderInfo[] {
  const symbols = Object.keys(BASE_PRICES)
  return Array.from({ length: 15 }, (_, i) => {
    const symbol = symbols[Math.floor(Math.random() * symbols.length)]
    const basePrice = BASE_PRICES[symbol]
    const side = Math.random() > 0.5 ? 'BUY' : 'SELL'
    const statuses: OrderInfo['status'][] = ['FILLED', 'CANCELED', 'REJECTED', 'EXPIRED']
    const status = statuses[Math.floor(Math.random() * statuses.length)]
    const qty = (Math.random() * 2 + 0.01).toFixed(4)
    return {
      orderId: `order_${2000 + i}`,
      symbol,
      side: side as 'BUY' | 'SELL',
      type: 'LIMIT',
      price: randomPrice(basePrice),
      origQty: qty,
      executedQty: status === 'FILLED' ? qty : '0',
      cummulativeQuoteQty: status === 'FILLED' ? (parseFloat(randomPrice(basePrice)) * parseFloat(qty)).toFixed(2) : '0',
      status,
      timeInForce: 'GTC',
      clientOrderId: '',
      transactTime: Date.now() - (i + 1) * 86400000,
      createTime: Date.now() - (i + 1) * 86400000,
      updateTime: Date.now() - i * 43200000,
    }
  })
}

export function mockOrderTrades(): import('@/types/order').TradeRecord[] {
  return Array.from({ length: 10 }, (_, i) => ({
    id: `trade_${i}`,
    orderId: `order_${2000 + i}`,
    symbol: 'BTCUSDT',
    side: (i % 2 === 0 ? 'BUY' : 'SELL') as 'BUY' | 'SELL',
    price: randomPrice(67500),
    quantity: randomQty(0.001, 0.5),
    quoteQty: randomPrice(67500, 0.01),
    commission: (Math.random() * 0.001).toFixed(8),
    commissionAsset: 'BNB',
    time: Date.now() - i * 3600000,
    isBuyer: i % 2 === 0,
  }))
}