<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useMarketStore } from '@/stores/market'
import { placeOrder } from '@/api/order'
import { getBalances } from '@/api/asset'
import { QUANTITY_PERCENTAGES } from '@/utils/constants'
import { formatPrice, formatQuantity } from '@/utils/format'
import Big from 'big.js'
import type { OrderSide, OrderType } from '@/types/order'
import type { AssetBalance } from '@/types/asset'

const marketStore = useMarketStore()

const activeTab = ref<OrderType>('LIMIT')
const side = ref<OrderSide>('BUY')
const price = ref('')
const quantity = ref('')
const balances = ref<AssetBalance[]>([])
const submitting = ref(false)

const baseAsset = computed(() => {
  const info = marketStore.currentSymbolInfo
  return info?.baseAsset || 'BTC'
})

const quoteAsset = computed(() => {
  const info = marketStore.currentSymbolInfo
  return info?.quoteAsset || 'USDT'
})

const availableBalance = computed(() => {
  const asset = side.value === 'BUY' ? quoteAsset.value : baseAsset.value
  const balance = balances.value.find((b) => b.currency === asset)
  return balance?.available || '0'
})

const estimatedTotal = computed(() => {
  if (!price.value || !quantity.value) return '0'
  try {
    return new Big(price.value).times(quantity.value).toString()
  } catch {
    return '0'
  }
})

const canSubmit = computed(() => {
  if (submitting.value) return false
  if (!quantity.value || new Big(quantity.value).lte(0)) return false
  if (activeTab.value === 'LIMIT' && (!price.value || new Big(price.value).lte(0))) return false
  return true
})

function setPercentage(pct: number) {
  if (!availableBalance.value) return
  try {
    const available = new Big(availableBalance.value)
    if (available.lte(0)) return

    let amount: Big
    if (side.value === 'BUY' && activeTab.value === 'LIMIT') {
      if (!price.value) return
      amount = available.times(pct).div(price.value)
    } else {
      amount = available.times(pct)
    }

    quantity.value = amount.toFixed(
      marketStore.currentSymbolInfo?.quantityPrecision || 4
    )
  } catch {
    // ignore
  }
}

async function handleSubmit() {
  if (!canSubmit.value) return

  submitting.value = true
  try {
    await placeOrder({
      symbol: marketStore.currentSymbol,
      side: side.value,
      type: activeTab.value,
      price: activeTab.value === 'LIMIT' ? price.value : undefined,
      quantity: quantity.value,
    })

    // Reset quantity
    quantity.value = ''
    if (activeTab.value === 'LIMIT') {
      price.value = ''
    }
  } catch (error) {
    console.error('Failed to place order:', error)
  } finally {
    submitting.value = false
  }
}

async function loadBalances() {
  try {
    balances.value = await getBalances()
  } catch (error) {
    console.error('Failed to load balances:', error)
  }
}

watch(
  () => marketStore.currentSymbol,
  () => {
    loadBalances()
  }
)

// Load balances on mount
loadBalances()

// Initialize price from current ticker
watch(
  () => marketStore.currentTicker,
  (ticker) => {
    if (ticker && !price.value) {
      price.value = ticker.lastPrice
    }
  },
  { immediate: true }
)
</script>

<template>
  <div class="order-panel">
    <div class="panel-header">
      <span class="panel-title">下单</span>
    </div>

    <!-- Limit/Market Tabs -->
    <div class="order-type-tabs">
      <button
        class="type-tab"
        :class="{ active: activeTab === 'LIMIT' }"
        @click="activeTab = 'LIMIT'"
      >
        限价
      </button>
      <button
        class="type-tab"
        :class="{ active: activeTab === 'MARKET' }"
        @click="activeTab = 'MARKET'"
      >
        市价
      </button>
    </div>

    <!-- Buy/Sell Toggle -->
    <div class="side-toggle">
      <button
        class="side-btn buy-btn"
        :class="{ active: side === 'BUY' }"
        @click="side = 'BUY'"
      >
        买入
      </button>
      <button
        class="side-btn sell-btn"
        :class="{ active: side === 'SELL' }"
        @click="side = 'SELL'"
      >
        卖出
      </button>
    </div>

    <!-- Available Balance -->
    <div class="balance-info">
      <span class="balance-label">可用</span>
      <span class="balance-value">
        {{ formatQuantity(availableBalance) }}
        {{ side === 'BUY' ? quoteAsset : baseAsset }}
      </span>
    </div>

    <!-- Price Input (Limit only) -->
    <div class="input-group" v-if="activeTab === 'LIMIT'">
      <label class="input-label">价格 ({{ quoteAsset }})</label>
      <input
        v-model="price"
        type="number"
        step="any"
        class="order-input"
        placeholder="0.00"
      />
    </div>

    <!-- Quantity Input -->
    <div class="input-group">
      <label class="input-label">数量 ({{ baseAsset }})</label>
      <input
        v-model="quantity"
        type="number"
        step="any"
        class="order-input"
        placeholder="0.00"
      />
    </div>

    <!-- Percentage Slider -->
    <div class="percentage-slider">
      <button
        v-for="pct in QUANTITY_PERCENTAGES"
        :key="pct"
        class="pct-btn"
        @click="setPercentage(pct)"
      >
        {{ pct * 100 }}%
      </button>
    </div>

    <!-- Estimated Total -->
    <div class="estimated-total" v-if="activeTab === 'LIMIT'">
      <span class="total-label">预估总额</span>
      <span class="total-value">{{ formatPrice(estimatedTotal) }} {{ quoteAsset }}</span>
    </div>

    <!-- Submit Button -->
    <button
      class="submit-btn"
      :class="{
        'submit-buy': side === 'BUY',
        'submit-sell': side === 'SELL',
      }"
      :disabled="!canSubmit"
      @click="handleSubmit"
    >
      {{ submitting ? '提交中...' : side === 'BUY' ? `买入 ${baseAsset}` : `卖出 ${baseAsset}` }}
    </button>
  </div>
</template>

<style scoped>
.order-panel {
  display: flex;
  flex-direction: column;
  padding: var(--spacing-sm);
  gap: var(--spacing-sm);
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.panel-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.order-type-tabs {
  display: flex;
  gap: 2px;
  background-color: var(--color-bg-tertiary);
  border-radius: var(--radius-md);
  padding: 2px;
}

.type-tab {
  flex: 1;
  padding: 4px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
  text-align: center;
}

.type-tab.active {
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

.side-toggle {
  display: flex;
  gap: var(--spacing-sm);
}

.side-btn {
  flex: 1;
  padding: 6px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
}

.side-btn.buy-btn.active {
  background-color: var(--color-green);
  color: #fff;
}

.side-btn.sell-btn.active {
  background-color: var(--color-red);
  color: #fff;
}

.balance-info {
  display: flex;
  justify-content: space-between;
  font-size: var(--font-size-xs);
}

.balance-label {
  color: var(--color-text-tertiary);
}

.balance-value {
  color: var(--color-text-secondary);
}

.input-group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.input-label {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.order-input {
  padding: 6px 8px;
  background-color: var(--color-bg-tertiary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  font-variant-numeric: tabular-nums;
}

.order-input:focus {
  border-color: var(--color-yellow);
}

.order-input::placeholder {
  color: var(--color-text-tertiary);
}

.percentage-slider {
  display: flex;
  gap: var(--spacing-xs);
}

.pct-btn {
  flex: 1;
  padding: 3px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  background-color: var(--color-bg-tertiary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
}

.pct-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.estimated-total {
  display: flex;
  justify-content: space-between;
  font-size: var(--font-size-xs);
}

.total-label {
  color: var(--color-text-tertiary);
}

.total-value {
  color: var(--color-text-primary);
}

.submit-btn {
  padding: 8px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  border-radius: var(--radius-md);
  color: #fff;
  transition: all var(--transition-fast);
  cursor: pointer;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.submit-buy {
  background-color: var(--color-green);
}

.submit-buy:hover:not(:disabled) {
  background-color: var(--color-green-hover);
}

.submit-sell {
  background-color: var(--color-red);
}

.submit-sell:hover:not(:disabled) {
  background-color: var(--color-red-hover);
}
</style>