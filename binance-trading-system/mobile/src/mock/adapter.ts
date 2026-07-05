/**
 * Mock 适配器 — 为 React Native 移动端拦截 axios 请求并返回 mock 数据
 */
import type { AxiosInstance } from 'axios'
import {
  mockSymbols, mockTicker, mockAllTickers, mockKlines, mockDepth, mockTrades,
  mockLogin, mockUserProfile, mockBalances, mockAssetFlow,
  mockPlaceOrder, mockOpenOrders, mockOrderHistory, mockOrderTrades,
} from './data'

function wrapResponse(data: unknown) {
  return { code: 0, data, message: 'ok' }
}

function getQueryParams(url: string): Record<string, string> {
  const params: Record<string, string> = {}
  const idx = url.indexOf('?')
  if (idx === -1) return params
  const search = url.slice(idx + 1)
  search.split('&').forEach((pair) => {
    const [k, v] = pair.split('=')
    if (k) params[decodeURIComponent(k)] = decodeURIComponent(v || '')
  })
  return params
}

export function installMockAdapter(axios: AxiosInstance) {
  // Intercept all requests and return mock data
  axios.interceptors.request.use(async (config) => {
    const url = config.url || ''
    const method = (config.method || 'get').toUpperCase()
    const query = getQueryParams(url)
    const path = url.split('?')[0]

    // Simulate network delay
    await new Promise((r) => setTimeout(r, 80 + Math.random() * 150))

    let data: unknown = null

    // ========== Auth ==========
    if (path === '/user/login' && method === 'POST') {
      data = mockLogin()
    } else if (path === '/user/register' && method === 'POST') {
      data = mockLogin()
    } else if (path === '/user/profile' && method === 'GET') {
      data = mockUserProfile()

    // ========== Market ==========
    } else if (path === '/market/symbols' && method === 'GET') {
      data = mockSymbols()
    } else if (path === '/market/ticker/all' && method === 'GET') {
      data = mockAllTickers()
    } else if (path === '/market/ticker' && method === 'GET') {
      data = mockTicker(query.symbol || 'BTCUSDT')
    } else if (path === '/market/klines' && method === 'GET') {
      const symbol = query.symbol || 'BTCUSDT'
      const interval = query.interval || '1h'
      const limit = parseInt(query.limit || '100', 10)
      data = mockKlines(symbol, interval, limit)
    } else if (path === '/market/depth' && method === 'GET') {
      const symbol = query.symbol || 'BTCUSDT'
      const limit = parseInt(query.limit || '20', 10)
      data = mockDepth(symbol, limit)
    } else if (path === '/market/trades' && method === 'GET') {
      const symbol = query.symbol || 'BTCUSDT'
      const limit = parseInt(query.limit || '50', 10)
      data = mockTrades(symbol, limit)

    // ========== Asset ==========
    } else if (path === '/asset/balances' && method === 'GET') {
      data = mockBalances()
    } else if (path === '/asset/flow' && method === 'GET') {
      data = mockAssetFlow()

    // ========== Order ==========
    } else if (path === '/order/place' && method === 'POST') {
      const body = config.data ? (typeof config.data === 'string' ? JSON.parse(config.data) : config.data) : {}
      data = mockPlaceOrder(body as any)
    } else if (path === '/order/cancel' && method === 'DELETE') {
      data = mockOpenOrders()[0]
    } else if (path === '/order/open' && method === 'GET') {
      data = mockOpenOrders()
    } else if (path === '/order/history' && method === 'GET') {
      data = mockOrderHistory()
    } else if (path === '/order/trades' && method === 'GET') {
      data = mockOrderTrades()

    // ========== Default: pass through ==========
    } else {
      return config
    }

    // Return mock response — reject the request and return data via adapter
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(config as any).adapter = () => {
      return Promise.resolve({
        data: wrapResponse(data),
        status: 200,
        statusText: 'OK',
        headers: { 'content-type': 'application/json' },
        config,
      })
    }
    return config
  })
}