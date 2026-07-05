export const DEFAULT_SYMBOL = 'BTCUSDT'

export const SYMBOLS = [
  'BTCUSDT',
  'ETHUSDT',
  'BNBUSDT',
  'SOLUSDT',
  'ADAUSDT',
  'XRPUSDT',
  'DOGEUSDT',
  'DOTUSDT',
  'MATICUSDT',
  'SHIBUSDT',
  'TRXUSDT',
  'AVAXUSDT',
  'LINKUSDT',
  'UNIUSDT',
  'ATOMUSDT',
  'ETCUSDT',
  'LTCUSDT',
  'FILUSDT',
  'APTUSDT',
  'ARBUSDT',
] as const

export const KLINE_INTERVALS = [
  { label: '1m', value: '1m' },
  { label: '5m', value: '5m' },
  { label: '15m', value: '15m' },
  { label: '30m', value: '30m' },
  { label: '1h', value: '1h' },
  { label: '4h', value: '4h' },
  { label: '1d', value: '1d' },
  { label: '1w', value: '1w' },
  { label: '1M', value: '1M' },
] as const

export const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/ws'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export const ORDER_SIDES = {
  BUY: 'BUY' as const,
  SELL: 'SELL' as const,
} as const

export const ORDER_TYPES = {
  LIMIT: 'LIMIT' as const,
  MARKET: 'MARKET' as const,
} as const

export const ORDER_STATUS_MAP: Record<string, string> = {
  NEW: '新订单',
  PARTIALLY_FILLED: '部分成交',
  FILLED: '完全成交',
  CANCELED: '已取消',
  PENDING_CANCEL: '取消中',
  REJECTED: '已拒绝',
  EXPIRED: '已过期',
}

export const QUANTITY_PERCENTAGES = [0.25, 0.5, 0.75, 1] as const

export const WS_RECONNECT_DELAY = 3000
export const WS_MAX_RECONNECT_DELAY = 30000
export const WS_HEARTBEAT_INTERVAL = 30000

export const TOKEN_KEY = 'binance_token'
export const USER_INFO_KEY = 'binance_user_info'
export const API_KEY_STORAGE_KEY = 'binance_api_key'
export const SECRET_KEY_STORAGE_KEY = 'binance_secret_key'