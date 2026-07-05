<script setup lang="ts">
import { computed } from 'vue'
import { useMarketStore } from '@/stores/market'
import { SYMBOLS } from '@/utils/constants'
import { formatPrice, formatPercent, formatVolume } from '@/utils/format'
import Big from 'big.js'

const marketStore = useMarketStore()

const tickerEntries = computed(() => {
  return SYMBOLS.map((symbol) => {
    const ticker = marketStore.tickerMap[symbol as string]
    return ticker ? { symbol, ticker } : null
  }).filter(Boolean) as { symbol: string; ticker: NonNullable<typeof marketStore.tickerMap[string]> }[]
})
</script>

<template>
  <div class="ticker-bar">
    <div class="ticker-scroll">
      <div
        v-for="entry in tickerEntries"
        :key="entry.symbol"
        class="ticker-item"
        @click="marketStore.setSymbol(entry.symbol)"
      >
        <span class="ticker-symbol">{{ entry.symbol }}</span>
        <span class="ticker-price">{{ formatPrice(entry.ticker.lastPrice, 2) }}</span>
        <span
          class="ticker-change"
          :class="new Big(entry.ticker.priceChange).gte(0) ? 'text-green' : 'text-red'"
        >
          {{ formatPercent(entry.ticker.priceChangePercent) }}
        </span>
        <span class="ticker-volume text-secondary">
          {{ formatVolume(entry.ticker.volume) }}
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ticker-bar {
  width: 100%;
  overflow: hidden;
  background-color: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
}

.ticker-scroll {
  display: flex;
  overflow-x: auto;
  padding: var(--spacing-xs) var(--spacing-lg);
  gap: var(--spacing-xl);
  white-space: nowrap;
  scrollbar-width: none;
}

.ticker-scroll::-webkit-scrollbar {
  display: none;
}

.ticker-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  cursor: pointer;
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--radius-sm);
  transition: background-color var(--transition-fast);
  font-size: var(--font-size-xs);
}

.ticker-item:hover {
  background-color: var(--color-bg-hover);
}

.ticker-symbol {
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

.ticker-price {
  color: var(--color-text-primary);
  font-variant-numeric: tabular-nums;
}

.ticker-change {
  font-variant-numeric: tabular-nums;
}

.ticker-volume {
  font-variant-numeric: tabular-nums;
}
</style>