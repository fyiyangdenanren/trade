import { ref, watch, onUnmounted } from 'vue'
import { useMarketStore } from '@/stores/market'
import { useWebSocket } from './useWebSocket'
import type { KlineData } from '@/types/market'

export function useKline() {
  const marketStore = useMarketStore()
  const { subscribe, unsubscribe } = useWebSocket()

  const currentInterval = ref('1h')
  const klineData = ref<KlineData[]>([])

  const klineChannel = computedChannel()

  function computedChannel() {
    return `kline_${marketStore.currentSymbol}_${currentInterval.value}`
  }

  function handleKlineWsMessage(data: any) {
    if (!data) return

    const newKline: KlineData = {
      openTime: data.t || data.openTime,
      open: data.o || data.open,
      high: data.h || data.high,
      low: data.l || data.low,
      close: data.c || data.close,
      volume: data.v || data.volume,
      closeTime: data.T || data.closeTime,
      quoteVolume: data.q || data.quoteVolume,
      trades: data.n || data.trades || 0,
      takerBuyBaseVolume: data.V || data.takerBuyBaseVolume || '0',
      takerBuyQuoteVolume: data.Q || data.takerBuyQuoteVolume || '0',
    }

    const existing = klineData.value
    if (existing.length > 0) {
      const lastCandle = existing[existing.length - 1]
      if (lastCandle.openTime === newKline.openTime) {
        // Update existing candle
        existing[existing.length - 1] = newKline
        klineData.value = [...existing]
      } else {
        // Add new candle
        klineData.value = [...existing, newKline].slice(-500)
      }
    } else {
      klineData.value = [newKline]
    }
  }

  async function fetchKlines() {
    try {
      const data = await marketStore.fetchKlines(currentInterval.value)
      klineData.value = data
    } catch (error) {
      console.error('Failed to fetch klines:', error)
    }
  }

  function setInterval(interval: string) {
    const oldChannel = computedChannel()
    currentInterval.value = interval

    // Unsubscribe from old channel
    unsubscribe(oldChannel, handleKlineWsMessage)

    // Subscribe to new channel if needed
    const newChannel = computedChannel()
    subscribe(newChannel, handleKlineWsMessage)

    // Fetch new data
    fetchKlines()
  }

  function subscribeToKline() {
    const channel = computedChannel()
    subscribe(channel, handleKlineWsMessage)
  }

  function unsubscribeFromKline() {
    const channel = computedChannel()
    unsubscribe(channel, handleKlineWsMessage)
  }

  // Watch for symbol changes
  watch(
    () => marketStore.currentSymbol,
    () => {
      fetchKlines()
    }
  )

  onUnmounted(() => {
    unsubscribeFromKline()
  })

  return {
    currentInterval,
    klineData,
    setInterval,
    fetchKlines,
    subscribeToKline,
    unsubscribeFromKline,
  }
}