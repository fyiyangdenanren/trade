<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { getOpenOrders, getOrderHistory, getTradeHistory } from '@/api/order'
import { formatPrice, formatQuantity, formatDate } from '@/utils/format'
import { ORDER_STATUS_MAP, SYMBOLS } from '@/utils/constants'
import type { OrderInfo } from '@/types/order'
import type { TradeRecord as OrderTradeRecord } from '@/types/order'
import { cancelOrder } from '@/api/order'

const activeTab = ref<'open' | 'history' | 'trades'>('open')

const openOrders = ref<OrderInfo[]>([])
const orderHistory = ref<OrderInfo[]>([])
const tradeHistory = ref<OrderTradeRecord[]>([])
const loading = ref(false)
const cancelling = ref<Set<string>>(new Set())

// Filters
const filterSymbol = ref('')
const filterSide = ref('')

const filteredOpenOrders = computed(() => {
  return openOrders.value.filter((o) => {
    if (filterSymbol.value && o.symbol !== filterSymbol.value) return false
    if (filterSide.value && o.side !== filterSide.value) return false
    return true
  })
})

const filteredOrderHistory = computed(() => {
  return orderHistory.value.filter((o) => {
    if (filterSymbol.value && o.symbol !== filterSymbol.value) return false
    if (filterSide.value && o.side !== filterSide.value) return false
    return true
  })
})

const filteredTradeHistory = computed(() => {
  return tradeHistory.value.filter((t) => {
    if (filterSymbol.value && t.symbol !== filterSymbol.value) return false
    if (filterSide.value && t.side !== filterSide.value) return false
    return true
  })
})

async function fetchData() {
  loading.value = true
  try {
    const [open, history, trades] = await Promise.all([
      getOpenOrders(),
      getOrderHistory(),
      getTradeHistory(),
    ])
    openOrders.value = open
    orderHistory.value = history
    tradeHistory.value = trades
  } catch (error) {
    console.error('Failed to load orders:', error)
  } finally {
    loading.value = false
  }
}

async function handleCancel(orderId: string) {
  cancelling.value.add(orderId)
  try {
    await cancelOrder(orderId)
    openOrders.value = openOrders.value.filter((o) => o.orderId !== orderId)
  } catch (error) {
    console.error('Failed to cancel order:', error)
  } finally {
    cancelling.value.delete(orderId)
  }
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <AppLayout>
    <div class="orders-page">
      <div class="page-header">
        <h1 class="page-title">订单管理</h1>
      </div>

      <!-- Filters -->
      <div class="filters">
        <select v-model="filterSymbol" class="filter-select">
          <option value="">全部交易对</option>
          <option v-for="symbol in SYMBOLS" :key="symbol" :value="symbol">{{ symbol }}</option>
        </select>
        <select v-model="filterSide" class="filter-select">
          <option value="">全部方向</option>
          <option value="BUY">买入</option>
          <option value="SELL">卖出</option>
        </select>
      </div>

      <!-- Tabs -->
      <div class="tabs">
        <button
          class="tab"
          :class="{ active: activeTab === 'open' }"
          @click="activeTab = 'open'"
        >
          当前委托
        </button>
        <button
          class="tab"
          :class="{ active: activeTab === 'history' }"
          @click="activeTab = 'history'"
        >
          历史订单
        </button>
        <button
          class="tab"
          :class="{ active: activeTab === 'trades' }"
          @click="activeTab = 'trades'"
        >
          成交记录
        </button>
      </div>

      <!-- Open Orders -->
      <div class="table-container" v-if="activeTab === 'open'">
        <table class="data-table" v-if="filteredOpenOrders.length > 0">
          <thead>
            <tr>
              <th>时间</th>
              <th>交易对</th>
              <th>方向</th>
              <th>类型</th>
              <th>价格</th>
              <th>数量</th>
              <th>已成交</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in filteredOpenOrders" :key="order.orderId">
              <td>{{ formatDate(order.createTime) }}</td>
              <td>{{ order.symbol }}</td>
              <td>
                <span :class="order.side === 'BUY' ? 'text-green' : 'text-red'">
                  {{ order.side === 'BUY' ? '买入' : '卖出' }}
                </span>
              </td>
              <td>{{ order.type === 'LIMIT' ? '限价' : '市价' }}</td>
              <td>{{ formatPrice(order.price) }}</td>
              <td>{{ formatQuantity(order.origQty) }}</td>
              <td>{{ formatQuantity(order.executedQty) }}</td>
              <td>{{ ORDER_STATUS_MAP[order.status] || order.status }}</td>
              <td>
                <button
                  class="cancel-btn"
                  @click="handleCancel(order.orderId)"
                  :disabled="cancelling.has(order.orderId)"
                >
                  {{ cancelling.has(order.orderId) ? '...' : '取消' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
        <div v-else-if="loading" class="empty-state">加载中...</div>
        <div v-else class="empty-state">暂无委托订单</div>
      </div>

      <!-- Order History -->
      <div class="table-container" v-if="activeTab === 'history'">
        <table class="data-table" v-if="filteredOrderHistory.length > 0">
          <thead>
            <tr>
              <th>时间</th>
              <th>交易对</th>
              <th>方向</th>
              <th>类型</th>
              <th>价格</th>
              <th>数量</th>
              <th>已成交</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in filteredOrderHistory" :key="order.orderId">
              <td>{{ formatDate(order.createTime) }}</td>
              <td>{{ order.symbol }}</td>
              <td>
                <span :class="order.side === 'BUY' ? 'text-green' : 'text-red'">
                  {{ order.side === 'BUY' ? '买入' : '卖出' }}
                </span>
              </td>
              <td>{{ order.type === 'LIMIT' ? '限价' : '市价' }}</td>
              <td>{{ formatPrice(order.price) }}</td>
              <td>{{ formatQuantity(order.origQty) }}</td>
              <td>{{ formatQuantity(order.executedQty) }}</td>
              <td>{{ ORDER_STATUS_MAP[order.status] || order.status }}</td>
            </tr>
          </tbody>
        </table>
        <div v-else-if="loading" class="empty-state">加载中...</div>
        <div v-else class="empty-state">暂无历史订单</div>
      </div>

      <!-- Trade History -->
      <div class="table-container" v-if="activeTab === 'trades'">
        <table class="data-table" v-if="filteredTradeHistory.length > 0">
          <thead>
            <tr>
              <th>时间</th>
              <th>交易对</th>
              <th>方向</th>
              <th>价格</th>
              <th>数量</th>
              <th>成交额</th>
              <th>手续费</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="trade in filteredTradeHistory" :key="trade.id">
              <td>{{ formatDate(trade.time) }}</td>
              <td>{{ trade.symbol }}</td>
              <td>
                <span :class="trade.side === 'BUY' ? 'text-green' : 'text-red'">
                  {{ trade.side === 'BUY' ? '买入' : '卖出' }}
                </span>
              </td>
              <td>{{ formatPrice(trade.price) }}</td>
              <td>{{ formatQuantity(trade.quantity) }}</td>
              <td>{{ formatPrice(trade.quoteQty) }}</td>
              <td>{{ formatQuantity(trade.commission) }} {{ trade.commissionAsset }}</td>
            </tr>
          </tbody>
        </table>
        <div v-else-if="loading" class="empty-state">加载中...</div>
        <div v-else class="empty-state">暂无成交记录</div>
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.orders-page {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  padding: var(--spacing-xl);
}

.page-header {
  margin-bottom: var(--spacing-lg);
}

.page-title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.filters {
  display: flex;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
}

.filter-select {
  padding: var(--spacing-sm) var(--spacing-md);
  background-color: var(--color-bg-tertiary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  cursor: pointer;
  min-width: 150px;
}

.filter-select:focus {
  border-color: var(--color-yellow);
  outline: none;
}

.tabs {
  display: flex;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-lg);
  border-bottom: 1px solid var(--color-border);
}

.tab {
  padding: var(--spacing-sm) var(--spacing-lg);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  border-bottom: 2px solid transparent;
  transition: all var(--transition-fast);
  cursor: pointer;
}

.tab:hover {
  color: var(--color-text-primary);
}

.tab.active {
  color: var(--color-yellow);
  border-bottom-color: var(--color-yellow);
}

.table-container {
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.data-table {
  width: 100%;
  font-size: var(--font-size-sm);
}

.data-table th {
  padding: var(--spacing-sm) var(--spacing-md);
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
  border-bottom: 1px solid var(--color-border);
}

.data-table td {
  padding: var(--spacing-sm) var(--spacing-md);
  color: var(--color-text-primary);
  border-bottom: 1px solid var(--color-border);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.data-table tr:hover td {
  background-color: var(--color-bg-hover);
}

.cancel-btn {
  font-size: var(--font-size-xs);
  color: var(--color-red);
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  transition: background-color var(--transition-fast);
}

.cancel-btn:hover:not(:disabled) {
  background-color: var(--color-red-bg);
}

.cancel-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.empty-state {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-4xl);
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}
</style>