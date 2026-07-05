/**
 * Vite Mock 插件 — 拦截 /api/* 请求并返回 mock 数据
 */
import type { Plugin, ViteDevServer } from 'vite'
import {
  mockSymbols, mockTickers, mockKlines, mockDepth, mockTrades,
  mockLogin, mockUserProfile, mockBalances, mockAssetFlow,
  mockPlaceOrder, mockOpenOrders, mockOrderHistory, mockOrderTrades,
} from './data'

function jsonResponse(data: unknown, status = 200) {
  const body = JSON.stringify({ code: 0, data, message: 'ok' })
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function parseBody(body: string): Record<string, unknown> {
  try { return JSON.parse(body) } catch { return {} }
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

export function mockPlugin(): Plugin {
  return {
    name: 'vite-mock-api',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/api/')) {
          return next()
        }

        const url = req.url
        const method = (req.method || 'GET').toUpperCase()

        // Simulate network delay
        await new Promise((r) => setTimeout(r, 100 + Math.random() * 200))

        try {
          let body = ''
          if (method === 'POST' || method === 'PUT') {
            body = await new Promise<string>((resolve) => {
              let data = ''
              req.on('data', (chunk) => { data += chunk })
              req.on('end', () => resolve(data))
            })
          }

          const query = getQueryParams(url)
          const parsedBody = parseBody(body)
          const path = url.split('?')[0]

          let result: unknown = null

          // ========== Auth ==========
          if (path === '/api/auth/login' && method === 'POST') {
            result = mockLogin()
          } else if (path === '/api/auth/register' && method === 'POST') {
            result = mockLogin()
          } else if (path === '/api/user/profile' && method === 'GET') {
            result = mockUserProfile()

          // ========== Market ==========
          } else if (path === '/api/market/symbols' && method === 'GET') {
            result = mockSymbols()
          } else if (path === '/api/market/tickers' && method === 'GET') {
            result = mockTickers()
          } else if (path === '/api/market/klines' && method === 'GET') {
            const symbol = query.symbol || 'BTCUSDT'
            const interval = query.interval || '1h'
            const limit = parseInt(query.limit || '500', 10)
            result = mockKlines(symbol, interval, limit)
          } else if (path === '/api/market/depth' && method === 'GET') {
            const symbol = query.symbol || 'BTCUSDT'
            const limit = parseInt(query.limit || '100', 10)
            result = mockDepth(symbol, limit)
          } else if (path === '/api/market/trades' && method === 'GET') {
            const symbol = query.symbol || 'BTCUSDT'
            const limit = parseInt(query.limit || '100', 10)
            result = mockTrades(symbol, limit)

          // ========== Asset ==========
          } else if (path === '/api/asset/balances' && method === 'GET') {
            result = mockBalances()
          } else if (path === '/api/asset/flow' && method === 'GET') {
            result = mockAssetFlow()

          // ========== Order ==========
          } else if (path === '/api/order/place' && method === 'POST') {
            result = mockPlaceOrder(parsedBody as { symbol: string; side: string; type: string; price?: string; quantity: string })
          } else if (path === '/api/order/open' && method === 'GET') {
            result = mockOpenOrders()
          } else if (path === '/api/order/history' && method === 'GET') {
            result = mockOrderHistory()
          } else if (path === '/api/order/trades' && method === 'GET') {
            result = mockOrderTrades()
          } else if (path.startsWith('/api/order/cancel/') && method === 'DELETE') {
            result = null
          } else if (path.startsWith('/api/order/detail/') && method === 'GET') {
            result = mockOpenOrders()[0]
          } else {
            // Unknown endpoint — pass through
            return next()
          }

          const response = jsonResponse(result)
          res.writeHead(response.status, Object.fromEntries(response.headers.entries()))
          res.end(await response.text())
        } catch (err) {
          console.error('[Mock] Error:', err)
          const errResp = jsonResponse(null, 500)
          res.writeHead(errResp.status, Object.fromEntries(errResp.headers.entries()))
          res.end(await errResp.text())
        }
      })
    },
  }
}