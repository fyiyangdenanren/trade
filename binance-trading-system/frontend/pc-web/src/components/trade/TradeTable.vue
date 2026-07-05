<script setup lang="ts">
import { computed } from 'vue'
import { useMarketStore } from '@/stores/market'
import { formatPrice, formatQuantity, formatTime } from '@/utils/format'
import Big from 'big.js'

const marketStore = useMarketStore()

const trades = computed(() => marketStore.recentTrades)
</script>

<template>
  <div class="trade-table-wrapper">
    <div class="table-header">
      <span class="table-title">最新成交</span>
    </div>

    <div class="table-container">
      <table class="data-table" v-if="trades.length > 0">
        <thead>
          <tr>
            <th>价格</th>
            <th>数量</th>
            <th>时间</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="trade in trades" :key="trade.id">
            <td>
              <span :class="trade.isBuyerMaker ? 'text-red' : 'text-green'">
                {{ formatPrice(trade.price, 2) }}
              </span>
            </td>
            <td>{{ formatQuantity(trade.quantity) }}</td>
            <td class="text-secondary">{{ formatTime(trade.time, 'HH:mm:ss') }}</td>
          </tr>
        </tbody>
      </table>

      <div v-else class="empty-state">暂无成交记录</div>
    </div>
  </div>
</template>

<style scoped>
.trade-table-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.table-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-xs) var(--spacing-sm);
  background-color: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
}

.table-title {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
  text-transform: uppercase;
}

.table-container {
  flex: 1;
  overflow: auto;
}

.data-table {
  width: 100%;
  font-size: var(--font-size-xs);
}

.data-table th {
  position: sticky;
  top: 0;
  padding: 2px var(--spacing-sm);
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-tertiary);
  font-weight: var(--font-weight-normal);
  white-space: nowrap;
  border-bottom: 1px solid var(--color-border);
}

.data-table td {
  padding: 1px var(--spacing-sm);
  color: var(--color-text-primary);
  border-bottom: 1px solid var(--color-border);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.data-table tr:hover td {
  background-color: var(--color-bg-hover);
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}
</style>