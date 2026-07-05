import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { SymbolInfo, Ticker24h, KlineData, DepthData, TradeRecord } from '@/types/market'
import { getSymbols, getTickers, getKlines, getDepth, getTrades } from '@/api/market'
import { DEFAULT_SYMBOL } from '@/utils/constants'

export const useMarketStore = defineStore('market', () => {
  const currentSymbol = ref<string>(DEFAULT_SYMBOL)
  const symbols = ref<SymbolInfo[]>([])
  const tickerMap = ref<Record<string, Ticker24h>>({})
  const klineData = ref<KlineData[]>([])
  const depthData = ref<DepthData | null>(null)
  const recentTrades = ref<TradeRecord[]>([])
  const loading = ref(false)

  const currentTicker = computed(() => {
    return tickerMap.value[currentSymbol.value] || null
  })

  const currentSymbolInfo = computed(() => {
    return symbols.value.find((s) => s.symbol === currentSymbol.value) || null
  })

  function setSymbol(symbol: string) {
    currentSymbol.value = symbol
  }

  async function fetchSymbols() {
    try {
      const data = await getSymbols()
      symbols.value = data
      return data
    } catch (error) {
      console.error('Failed to fetch symbols:', error)
      throw error
    }
  }

  async function fetchTickers() {
    try {
      const data = await getTickers()
      const map: Record<string, Ticker24h> = {}
      data.forEach((ticker) => {
        map[ticker.symbol] = ticker
      })
      tickerMap.value = map
      return data
    } catch (error) {
      console.error('Failed to fetch tickers:', error)
      throw error
    }
  }

  async function fetchKlines(interval: string, limit = 500) {
    loading.value = true
    try {
      const data = await getKlines(currentSymbol.value, interval, limit)
      klineData.value = data
      return data
    } catch (error) {
      console.error('Failed to fetch klines:', error)
      throw error
    } finally {
      loading.value = false
    }
  }

  async function fetchDepth(limit = 100) {
    try {
      const data = await getDepth(currentSymbol.value, limit)
      depthData.value = data
      return data
    } catch (error) {
      console.error('Failed to fetch depth:', error)
      throw error
    }
  }

  async function fetchRecentTrades(limit = 100) {
    try {
      const data = await getTrades(currentSymbol.value, limit)
      recentTrades.value = data
      return data
    } catch (error) {
      console.error('Failed to fetch trades:', error)
      throw error
    }
  }

  function updateTicker(symbol: string, ticker: Ticker24h) {
    tickerMap.value = { ...tickerMap.value, [symbol]: ticker }
  }

  function updateKlineData(data: KlineData[]) {
    klineData.value = data
  }

  function updateDepthData(data: DepthData) {
    depthData.value = data
  }

  function updateRecentTrades(trades: TradeRecord[]) {
    recentTrades.value = trades
  }

  function addRecentTrade(trade: TradeRecord) {
    recentTrades.value = [trade, ...recentTrades.value].slice(0, 100)
  }

  return {
    currentSymbol,
    symbols,
    tickerMap,
    klineData,
    depthData,
    recentTrades,
    loading,
    currentTicker,
    currentSymbolInfo,
    setSymbol,
    fetchSymbols,
    fetchTickers,
    fetchKlines,
    fetchDepth,
    fetchRecentTrades,
    updateTicker,
    updateKlineData,
    updateDepthData,
    updateRecentTrades,
    addRecentTrade,
  }
})