import { ref, watch, onUnmounted } from 'vue'
import { useMarketStore } from '@/stores/market'
import { useWebSocket } from './useWebSocket'
import type { DepthData, DepthLevel } from '@/types/market'
import Big from 'big.js'

export function useDepth() {
  const marketStore = useMarketStore()
  const { subscribe, unsubscribe } = useWebSocket()

  const depthData = ref<DepthData | null>(null)
  const depthChannel = ref(`depth_${marketStore.currentSymbol}`)

  function handleDepthWsMessage(data: any) {
    if (!data) return

    const currentDepth = depthData.value

    if (!currentDepth || data.U === undefined) {
      // Full refresh
      depthData.value = {
        lastUpdateId: data.lastUpdateId || data.u,
        bids: (data.bids || data.b || []).map(
          (item: any[]): DepthLevel => ({
            price: item[0]?.toString() || '0',
            quantity: item[1]?.toString() || '0',
          })
        ),
        asks: (data.asks || data.a || []).map(
          (item: any[]): DepthLevel => ({
            price: item[0]?.toString() || '0',
            quantity: item[1]?.toString() || '0',
          })
        ),
      }
      return
    }

    // Incremental update for bids
    const bidsToUpdate = data.bids || data.b || []
    const asksToUpdate = data.asks || data.a || []

    let updatedBids = [...currentDepth.bids]
    let updatedAsks = [...currentDepth.asks]

    bidsToUpdate.forEach((item: any[]) => {
      const price = item[0]?.toString() || '0'
      const qty = item[1]?.toString() || '0'
      updatedBids = updateLevel(updatedBids, price, qty, 'bids')
    })

    asksToUpdate.forEach((item: any[]) => {
      const price = item[0]?.toString() || '0'
      const qty = item[1]?.toString() || '0'
      updatedAsks = updateLevel(updatedAsks, price, qty, 'asks')
    })

    depthData.value = {
      lastUpdateId: data.lastUpdateId || data.u || currentDepth.lastUpdateId,
      bids: updatedBids,
      asks: updatedAsks,
    }
  }

  function updateLevel(
    levels: DepthLevel[],
    price: string,
    quantity: string,
    side: 'bids' | 'asks'
  ): DepthLevel[] {
    const idx = levels.findIndex((l) => l.price === price)
    const qty = new Big(quantity)

    if (qty.eq(0)) {
      // Remove level
      if (idx !== -1) {
        return levels.filter((_, i) => i !== idx)
      }
      return levels
    }

    if (idx !== -1) {
      // Update existing
      const updated = [...levels]
      updated[idx] = { price, quantity }
      return updated
    }

    // Insert new level
    const newLevel: DepthLevel = { price, quantity }
    const combined = [...levels, newLevel]
    combined.sort((a, b) => {
      const cmp = new Big(b.price).minus(a.price)
      return side === 'bids' ? cmp.toNumber() : -cmp.toNumber()
    })
    return combined.slice(0, 100)
  }

  async function fetchDepth() {
    try {
      const data = await marketStore.fetchDepth()
      depthData.value = data
    } catch (error) {
      console.error('Failed to fetch depth:', error)
    }
  }

  function subscribeToDepth() {
    const channel = `depth_${marketStore.currentSymbol}`
    depthChannel.value = channel
    subscribe(channel, handleDepthWsMessage)
  }

  function unsubscribeFromDepth() {
    subscribe(depthChannel.value, handleDepthWsMessage)
    unsubscribe(depthChannel.value, handleDepthWsMessage)
  }

  watch(
    () => marketStore.currentSymbol,
    () => {
      unsubscribeFromDepth()
      depthChannel.value = `depth_${marketStore.currentSymbol}`
      fetchDepth()
      subscribeToDepth()
    }
  )

  onUnmounted(() => {
    unsubscribeFromDepth()
  })

  return {
    depthData,
    fetchDepth,
    subscribeToDepth,
    unsubscribeFromDepth,
  }
}