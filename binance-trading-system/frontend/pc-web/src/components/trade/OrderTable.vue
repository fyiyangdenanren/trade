<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getOpenOrders, cancelOrder } from '@/api/order'
import { formatPrice, formatQuantity, formatTime } from '@/utils/format'
import { ORDER_STATUS_MAP } from '@/utils/constants'
import type { OrderInfo } from '@/types/order'

const orders = ref<OrderInfo[]>([])
const loading = ref(false)
const cancelling = ref<Set<string>>(new Set())

async function fetchOrders() {
  loading.value = true
  try {
    orders.value = await getOpenOrders()
  } catch (error) {
    console.error('Failed to fetch orders:', error)
  } finally {
    loading.value = false
  }
}

async function handleCancel(orderId: string) {
  cancelling.value.add(orderId)
  try {
    await cancelOrder(orderId)
    orders.value = orders.value.filter((o) => o.orderId !== orderId)
  } catch (error) {
    console.error('Failed to cancel order:', error)
  } finally {
    cancelling.value.delete(orderId)
  }
}

onMounted(() => {
  fetchOrders()
})
</script>

<template>
  <div class="order-table-wrapper">
    <div class="table-header">
      <span class="table-title">当前委托</span>
      <button class="refresh-btn" @click="fetchOrders">刷新</button>
    </div>

    <div class="table-container">
      <table class="data-table" v-if="orders.length > 0">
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
          <tr v-for="order in orders" :key="order.orderId">
            <td>{{ formatTime(order.createTime, 'HH:mm:ss') }}</td>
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
            <td>
              <span class="status-tag">{{ ORDER_STATUS_MAP[order.status] || order.status }}</span>
            </td>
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
  </div>
</template>

<style scoped>
.order-table-wrapper {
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

.refresh-btn {
  font-size: var(--font-size-xs);
  color: var(--color-blue);
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  transition: background-color var(--transition-fast);
}

.refresh-btn:hover {
  background-color: var(--color-blue-bg);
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
  padding: 4px var(--spacing-sm);
  background-color: var(--color-bg-tertiary);
  color: var(--color-text-tertiary);
  font-weight: var(--font-weight-normal);
  white-space: nowrap;
  border-bottom: 1px solid var(--color-border);
}

.data-table td {
  padding: 4px var(--spacing-sm);
  color: var(--color-text-primary);
  border-bottom: 1px solid var(--color-border);
  white-space: nowrap;
}

.data-table tr:hover td {
  background-color: var(--color-bg-hover);
}

.status-tag {
  font-size: var(--font-size-xs);
}

.cancel-btn {
  font-size: var(--font-size-xs);
  color: var(--color-red);
  padding: 2px 6px;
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
  height: 100%;
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}
</style>