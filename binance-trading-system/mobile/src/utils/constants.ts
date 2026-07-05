import { KlineInterval } from '@/types/market';

export const DEFAULT_SYMBOL = 'BTCUSDT';

export const SYMBOLS: string[] = [
  'BTCUSDT',
  'ETHUSDT',
  'BNBUSDT',
  'SOLUSDT',
  'XRPUSDT',
  'ADAUSDT',
  'DOGEUSDT',
  'AVAXUSDT',
  'DOTUSDT',
  'MATICUSDT',
  'LINKUSDT',
  'UNIUSDT',
  'SHIBUSDT',
  'LTCUSDT',
  'ATOMUSDT',
  'ETCUSDT',
  'FILUSDT',
  'APTUSDT',
  'ARBUSDT',
  'OPUSDT',
];

export const KLINE_INTERVALS: { key: KlineInterval; label: string }[] = [
  { key: '1m', label: '1m' },
  { key: '5m', label: '5m' },
  { key: '15m', label: '15m' },
  { key: '30m', label: '30m' },
  { key: '1h', label: '1H' },
  { key: '4h', label: '4H' },
  { key: '1d', label: '1D' },
  { key: '1w', label: '1W' },
  { key: '1M', label: '1M' },
];

export const MOCK_MODE = true

export const WS_URL = 'wss://stream.binance.com:9443/ws';

export const API_BASE_URL = 'http://10.0.2.2:8080/api';

export const AUTH_TOKEN_KEY = 'auth_token';
export const USER_INFO_KEY = 'user_info';
export const API_KEY_STORAGE = 'api_key';
export const SECRET_KEY_STORAGE = 'secret_key';