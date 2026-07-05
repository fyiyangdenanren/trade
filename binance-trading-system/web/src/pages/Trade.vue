<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppLayout from '@/components/layout/AppLayout.vue'
import SymbolSelector from '@/components/trade/SymbolSelector.vue'
import TickerBar from '@/components/trade/TickerBar.vue'
import KlineChart from '@/components/trade/KlineChart.vue'
import DepthChart from '@/components/trade/DepthChart.vue'
import OrderBook from '@/components/trade/OrderBook.vue'
import OrderPanel from '@/components/trade/OrderPanel.vue'
import OrderTable from '@/components/trade/OrderTable.vue'
import TradeTable from '@/components/trade/TradeTable.vue'
import { useMarketStore } from '@/stores/market'
import { useWebSocket } from '@/composables/useWebSocket'

const route = useRoute()
const marketStore = useMarketStore()
const { connect, disconnect, subscribe, unsubscribe } = useWebSocket()

const bottomTab = ref<'orders' | 'trades'>('orders')

// Watch for symbol from route params
watch(
  () => route.params.symbol,
  (symbol) => {
    if (symbol && typeof symbol === 'string') {
      marketStore.setSymbol(symbol)
    }
  },
  { immediate: true }
)

onMounted(async () => {
  // Connect WebSocket
  connect()

  // Fetch initial data
  try {
    await Promise.all([
      marketStore.fetchSymbols(),
      marketStore.fetchTickers(),
      marketStore.fetchKlines('1h'),
      marketStore.fetchDepth(),
      marketStore.fetchRecentTrades(),
    ])
  } catch (error) {
    console.error('Failed to fetch initial data:', error)
  }

  // Subscribe to ticker updates
  subscribe('ticker', (data: any) => {
    if (data?.symbol) {
      marketStore.updateTicker(data.symbol, data)
    }
  })

  // Subscribe to trade updates
  subscribe('trade', (data: any) => {
    if (data?.symbol === marketStore.currentSymbol) {
      marketStore.addRecentTrade(data)
    }
  })
})

onUnmounted(() => {
  unsubscribe('ticker')
  unsubscribe('trade')
  disconnect()
})
</script>

<template>
  <AppLayout>
    <div class="trade-page">
      <!-- Top: Ticker Bar -->
      <div class="trade-ticker-bar">
        <TickerBar />
      </div>

      <!-- Main Content: 3-column layout -->
      <div class="trade-main">
        <!-- Left Column: Sidebar is handled by AppLayout -->

        <!-- Center Column: Chart + Bottom Panels -->
        <div class="trade-center">
          <div class="center-top">
            <div class="symbol-header">
              <SymbolSelector />
              <div class="current-ticker-info" v-if="marketStore.currentTicker">
                <span class="last-price" :class="parseFloat(marketStore.currentTicker.priceChange) >= 0 ? 'text-green' : 'text-red'">
                  {{ marketStore.currentTicker.lastPrice }}
                </span>
                <span class="change-info">
                  <span :class="parseFloat(marketStore.currentTicker.priceChange) >= 0 ? 'text-green' : 'text-red'">
                    {{ marketStore.currentTicker.priceChange }}
                  </span>
                  <span class="text-secondary">
                    {{ marketStore.currentTicker.priceChangePercent }}%
                  </span>
                </span>
                <span class="text-secondary">高 {{ marketStore.currentTicker.highPrice }}</span>
                <span class="text-secondary">低 {{ marketStore.currentTicker.lowPrice }}</span>
                <span class="text-secondary">24h量 {{ marketStore.currentTicker.volume }}</span>
              </div>
            </div>
            <div class="kline-chart-area">
              <KlineChart />
            </div>
          </div>
          <div class="center-bottom">
            <div class="bottom-tabs">
              <button
                class="bottom-tab"
                :class="{ active: bottomTab === 'orders' }"
                @click="bottomTab = 'orders'"
              >
                当前委托
              </button>
              <button
                class="bottom-tab"
                :class="{ active: bottomTab === 'trades' }"
                @click="bottomTab = 'trades'"
              >
                最新成交
              </button>
            </div>
            <div class="bottom-content">
              <OrderTable v-if="bottomTab === 'orders'" />
              <TradeTable v-else />
            </div>
          </div>
        </div>

        <!-- Right Column: Order Panel + Order Book + Depth -->
        <div class="trade-right">
          <div class="right-section">
            <OrderPanel />
          </div>
          <div class="right-section right-depth">
            <DepthChart />
          </div>
          <div class="right-section right-orderbook">
            <OrderBook />
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.trade-page {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.trade-ticker-bar {
  flex-shrink: 0;
}

.trade-main {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.trade-center {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.center-top {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
}

.symbol-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-lg);
  padding: var(--spacing-sm) var(--spacing-md);
  background-color: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.current-ticker-info {
  display: flex;
  align-items: center;
  gap: var(--spacing-lg);
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.last-price {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
}

.change-info {
  display: flex;
  gap: var(--spacing-xs);
}

.kline-chart-area {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.center-bottom {
  display: flex;
  flex-direction: column;
  height: 240px;
  flex-shrink: 0;
  border-top: 1px solid var(--color-border);
}

.bottom-tabs {
  display: flex;
  background-color: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
}

.bottom-tab {
  padding: var(--spacing-sm) var(--spacing-lg);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  border-bottom: 2px solid transparent;
  transition: all var(--transition-fast);
  cursor: pointer;
}

.bottom-tab:hover {
  color: var(--color-text-primary);
}

.bottom-tab.active {
  color: var(--color-yellow);
  border-bottom-color: var(--color-yellow);
}

.bottom-content {
  flex: 1;
  overflow: hidden;
}

.trade-right {
  width: var(--order-panel-width);
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  overflow-y: auto;
  padding: var(--spacing-xs);
  border-left: 1px solid var(--color-border);
}

.right-section {
  flex-shrink: 0;
}

.right-depth {
  height: 150px;
}

.right-orderbook {
  flex: 1;
  min-height: 200px;
}
</style>