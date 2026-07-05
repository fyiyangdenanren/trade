<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDepth } from '@/composables/useDepth'
import { formatPrice, formatQuantity } from '@/utils/format'
import Big from 'big.js'
import type { DepthLevel } from '@/types/market'

const { depthData, subscribeToDepth, unsubscribeFromDepth } = useDepth()

const maxRows = 20

// Track highlighted entries
const highlightedBids = ref<Set<string>>(new Set())
const highlightedAsks = ref<Set<string>>(new Set())

const bidRows = computed(() => {
  if (!depthData.value) return []
  const bids = depthData.value.bids.slice(0, maxRows)
  let cumulative = new Big(0)
  return bids.map((bid) => {
    cumulative = cumulative.plus(bid.quantity)
    return {
      price: bid.price,
      quantity: bid.quantity,
      cumulative: cumulative.toString(),
      isHighlighted: highlightedBids.value.has(bid.price),
    }
  })
})

const askRows = computed(() => {
  if (!depthData.value) return []
  const asks = depthData.value.asks.slice(0, maxRows).reverse()
  let cumulative = new Big(0)
  return asks.map((ask) => {
    cumulative = cumulative.plus(ask.quantity)
    return {
      price: ask.price,
      quantity: ask.quantity,
      cumulative: cumulative.toString(),
      isHighlighted: highlightedAsks.value.has(ask.price),
    }
  })
})

const maxCumulative = computed(() => {
  if (!depthData.value) return '0'
  const bidTotal = depthData.value.bids.slice(0, maxRows).reduce(
    (sum, b) => sum.plus(b.quantity),
    new Big(0)
  )
  const askTotal = depthData.value.asks.slice(0, maxRows).reduce(
    (sum, a) => sum.plus(a.quantity),
    new Big(0)
  )
  return bidTotal.gt(askTotal) ? bidTotal.toString() : askTotal.toString()
})

function getBarWidth(cumulative: string): string {
  try {
    const max = new Big(maxCumulative.value)
    if (max.eq(0)) return '0%'
    return new Big(cumulative).div(max).times(100).toFixed(1) + '%'
  } catch {
    return '0%'
  }
}

watch(
  () => depthData.value,
  (newVal, oldVal) => {
    if (!newVal || !oldVal) return

    // Find new price levels
    const newBidPrices = new Set(newVal.bids.map((b) => b.price))
    const newAskPrices = new Set(newVal.asks.map((a) => a.price))
    const oldBidPrices = new Set(oldVal.bids.map((b) => b.price))
    const oldAskPrices = new Set(oldVal.asks.map((a) => a.price))

    const newBids = new Set([...newBidPrices].filter((x) => !oldBidPrices.has(x)))
    const newAsks = new Set([...newAskPrices].filter((x) => !oldAskPrices.has(x)))

    if (newBids.size > 0) {
      highlightedBids.value = newBids
      setTimeout(() => { highlightedBids.value = new Set() }, 1000)
    }
    if (newAsks.size > 0) {
      highlightedAsks.value = newAsks
      setTimeout(() => { highlightedAsks.value = new Set() }, 1000)
    }
  }
)
</script>

<template>
  <div class="order-book">
    <div class="book-header">
      <span class="book-title">订单簿</span>
    </div>

    <div class="book-columns">
      <!-- Bid Column -->
      <div class="book-column bid-column">
        <div class="column-header">
          <span>价格</span>
          <span>数量</span>
          <span>累计</span>
        </div>
        <div class="book-rows">
          <div
            v-for="row in bidRows"
            :key="'bid-' + row.price"
            class="book-row"
            :class="{ highlighted: row.isHighlighted }"
          >
            <div class="depth-bar depth-bar-bid" :style="{ width: getBarWidth(row.cumulative) }" />
            <span class="price text-green">{{ formatPrice(row.price, 2) }}</span>
            <span class="quantity">{{ formatQuantity(row.quantity) }}</span>
            <span class="cumulative text-secondary">{{ formatQuantity(row.cumulative) }}</span>
          </div>
        </div>
      </div>

      <!-- Ask Column -->
      <div class="book-column ask-column">
        <div class="column-header">
          <span>价格</span>
          <span>数量</span>
          <span>累计</span>
        </div>
        <div class="book-rows">
          <div
            v-for="row in askRows"
            :key="'ask-' + row.price"
            class="book-row"
            :class="{ highlighted: row.isHighlighted }"
          >
            <div class="depth-bar depth-bar-ask" :style="{ width: getBarWidth(row.cumulative) }" />
            <span class="price text-red">{{ formatPrice(row.price, 2) }}</span>
            <span class="quantity">{{ formatQuantity(row.quantity) }}</span>
            <span class="cumulative text-secondary">{{ formatQuantity(row.cumulative) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.order-book {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.book-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-xs) var(--spacing-sm);
  background-color: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.book-title {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  text-transform: uppercase;
}

.book-columns {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.book-column {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.column-header {
  display: flex;
  padding: 2px var(--spacing-sm);
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  border-bottom: 1px solid var(--color-border);
}

.column-header span {
  flex: 1;
  text-align: right;
}

.column-header span:first-child {
  text-align: left;
}

.book-rows {
  flex: 1;
  overflow-y: auto;
}

.book-row {
  display: flex;
  position: relative;
  padding: 1px var(--spacing-sm);
  font-size: var(--font-size-xs);
  font-variant-numeric: tabular-nums;
  transition: background-color var(--transition-fast);
}

.book-row:hover {
  background-color: rgba(255, 255, 255, 0.03);
}

.book-row.highlighted {
  animation: highlight-row 1s ease-out;
}

.depth-bar {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  opacity: 0.15;
  pointer-events: none;
}

.depth-bar-bid {
  background-color: var(--color-green);
}

.depth-bar-ask {
  background-color: var(--color-red);
}

.price {
  flex: 1;
  text-align: left;
  z-index: 1;
}

.quantity {
  flex: 1;
  text-align: right;
  color: var(--color-text-primary);
  z-index: 1;
}

.cumulative {
  flex: 1;
  text-align: right;
  z-index: 1;
}

@keyframes highlight-row {
  0% {
    background-color: rgba(255, 255, 255, 0.1);
  }
  100% {
    background-color: transparent;
  }
}
</style>