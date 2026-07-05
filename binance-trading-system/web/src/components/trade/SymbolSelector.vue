<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useMarketStore } from '@/stores/market'
import { SYMBOLS } from '@/utils/constants'
import { formatPrice, formatPercent } from '@/utils/format'
import Big from 'big.js'

const marketStore = useMarketStore()

const searchQuery = ref('')
const showDropdown = ref(false)
const favorites = ref<string[]>(['BTCUSDT', 'ETHUSDT'])
const wrapperRef = ref<HTMLElement | null>(null)

const filteredSymbols = computed(() => {
  const q = searchQuery.value.toUpperCase().trim()
  let list = SYMBOLS as unknown as string[]

  // Show favorites first if no search
  if (!q) {
    const favs = list.filter((s) => favorites.value.includes(s))
    const others = list.filter((s) => !favorites.value.includes(s))
    return [...favs, ...others]
  }

  return list.filter((s) => s.includes(q))
})

function selectSymbol(symbol: string) {
  marketStore.setSymbol(symbol)
  searchQuery.value = ''
  showDropdown.value = false
}

function toggleFavorite(symbol: string) {
  const idx = favorites.value.indexOf(symbol)
  if (idx >= 0) {
    favorites.value.splice(idx, 1)
  } else {
    favorites.value.push(symbol)
  }
}

function isFavorite(symbol: string): boolean {
  return favorites.value.includes(symbol)
}

function handleClickOutside(event: MouseEvent) {
  if (wrapperRef.value && !wrapperRef.value.contains(event.target as Node)) {
    showDropdown.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickOutside)
})
</script>

<template>
  <div class="symbol-selector" ref="wrapperRef">
    <div class="selector-input" @click="showDropdown = !showDropdown">
      <span class="current-symbol">{{ marketStore.currentSymbol }}</span>
      <span
        v-if="marketStore.currentTicker"
        class="current-price"
        :class="new Big(marketStore.currentTicker.priceChange).gte(0) ? 'text-green' : 'text-red'"
      >
        {{ formatPrice(marketStore.currentTicker.lastPrice, 2) }}
      </span>
      <svg class="chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </div>

    <div class="dropdown" v-if="showDropdown">
      <div class="search-box">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="搜索交易对..."
          class="search-input"
          @click.stop
        />
      </div>

      <div class="symbol-list">
        <div
          v-for="symbol in filteredSymbols"
          :key="symbol"
          class="symbol-item"
          :class="{ active: symbol === marketStore.currentSymbol }"
          @click="selectSymbol(symbol)"
        >
          <span class="star" @click.stop="toggleFavorite(symbol)">
            {{ isFavorite(symbol) ? '★' : '☆' }}
          </span>
          <span class="symbol-name">{{ symbol }}</span>
          <span class="symbol-price" v-if="marketStore.tickerMap[symbol]">
            {{ formatPrice(marketStore.tickerMap[symbol].lastPrice, 2) }}
          </span>
          <span
            class="symbol-change"
            v-if="marketStore.tickerMap[symbol]"
            :class="new Big(marketStore.tickerMap[symbol].priceChange).gte(0) ? 'text-green' : 'text-red'"
          >
            {{ formatPercent(marketStore.tickerMap[symbol].priceChangePercent) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.symbol-selector {
  position: relative;
}

.selector-input {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-sm);
  background-color: var(--color-bg-tertiary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  min-width: 180px;
  transition: border-color var(--transition-fast);
}

.selector-input:hover {
  border-color: var(--color-border-light);
}

.current-symbol {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.current-price {
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
}

.chevron {
  margin-left: auto;
  color: var(--color-text-secondary);
}

.dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: var(--spacing-xs);
  width: 320px;
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  z-index: 300;
  overflow: hidden;
}

.search-box {
  padding: var(--spacing-sm);
  border-bottom: 1px solid var(--color-border);
}

.search-input {
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md);
  background-color: var(--color-bg-tertiary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
}

.search-input::placeholder {
  color: var(--color-text-tertiary);
}

.search-input:focus {
  border-color: var(--color-yellow);
}

.symbol-list {
  max-height: 360px;
  overflow-y: auto;
}

.symbol-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  cursor: pointer;
  transition: background-color var(--transition-fast);
  font-size: var(--font-size-sm);
}

.symbol-item:hover {
  background-color: var(--color-bg-hover);
}

.symbol-item.active {
  background-color: var(--color-yellow-bg);
}

.star {
  color: var(--color-yellow);
  font-size: var(--font-size-lg);
  width: 20px;
  text-align: center;
}

.symbol-name {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  min-width: 80px;
}

.symbol-price {
  margin-left: auto;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
}

.symbol-change {
  min-width: 60px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>