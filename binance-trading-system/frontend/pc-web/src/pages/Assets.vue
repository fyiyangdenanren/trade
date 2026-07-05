<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { getBalances, getAssetFlow } from '@/api/asset'
import { formatPrice, formatDate, formatUSDT } from '@/utils/format'
import Big from 'big.js'
import type { AssetBalance, AssetFlow } from '@/types/asset'

const balances = ref<AssetBalance[]>([])
const assetFlow = ref<AssetFlow[]>([])
const loading = ref(false)
const flowLoading = ref(false)

const totalUsdtValue = computed(() => {
  const total = balances.value.reduce((sum, b) => {
    try {
      return sum.plus(b.usdtValue || '0')
    } catch {
      return sum
    }
  }, new Big(0))
  return total.toFixed(2)
})

async function fetchData() {
  loading.value = true
  try {
    balances.value = await getBalances()
  } catch (error) {
    console.error('Failed to load balances:', error)
  } finally {
    loading.value = false
  }

  flowLoading.value = true
  try {
    assetFlow.value = await getAssetFlow({ pageSize: 20 })
  } catch (error) {
    console.error('Failed to load asset flow:', error)
  } finally {
    flowLoading.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>

<template>
  <AppLayout>
    <div class="assets-page">
      <div class="page-header">
        <h1 class="page-title">资产总览</h1>
      </div>

      <div class="total-valuation">
        <span class="valuation-label">总估值 (USDT)</span>
        <span class="valuation-value">{{ formatUSDT(totalUsdtValue) }}</span>
      </div>

      <div class="section">
        <h2 class="section-title">资产列表</h2>
        <div class="table-container">
          <table class="data-table" v-if="balances.length > 0">
            <thead>
              <tr>
                <th>币种</th>
                <th>可用</th>
                <th>冻结</th>
                <th>总额</th>
                <th>USDT估值</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="balance in balances" :key="balance.currency">
                <td>
                  <span class="currency-name">{{ balance.currency }}</span>
                </td>
                <td>{{ formatPrice(balance.available, 8) }}</td>
                <td>{{ formatPrice(balance.frozen, 8) }}</td>
                <td>{{ formatPrice(balance.total, 8) }}</td>
                <td>{{ formatUSDT(balance.usdtValue) }}</td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="loading" class="empty-state">加载中...</div>
          <div v-else class="empty-state">暂无资产</div>
        </div>
      </div>

      <div class="section">
        <h2 class="section-title">资产流水</h2>
        <div class="table-container">
          <table class="data-table" v-if="assetFlow.length > 0">
            <thead>
              <tr>
                <th>时间</th>
                <th>币种</th>
                <th>数量</th>
                <th>类型</th>
                <th>状态</th>
                <th>TxID</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="flow in assetFlow" :key="flow.id">
                <td>{{ formatDate(flow.createTime) }}</td>
                <td>{{ flow.currency }}</td>
                <td>{{ formatPrice(flow.amount, 8) }}</td>
                <td>{{ flow.type }}</td>
                <td>
                  <span class="status-tag">{{ flow.status }}</span>
                </td>
                <td class="text-secondary">
                  <span class="truncate" style="max-width: 120px; display: inline-block">{{ flow.txId }}</span>
                </td>
              </tr>
            </tbody>
          </table>
          <div v-else-if="flowLoading" class="empty-state">加载中...</div>
          <div v-else class="empty-state">暂无流水记录</div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.assets-page {
  width: 100%;
  height: 100%;
  overflow-y: auto;
  padding: var(--spacing-xl);
}

.page-header {
  margin-bottom: var(--spacing-xl);
}

.page-title {
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.total-valuation {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding: var(--spacing-xl);
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  margin-bottom: var(--spacing-xl);
}

.valuation-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.valuation-value {
  font-size: var(--font-size-4xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
  font-variant-numeric: tabular-nums;
}

.section {
  margin-bottom: var(--spacing-xl);
}

.section-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-bottom: var(--spacing-md);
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

.currency-name {
  font-weight: var(--font-weight-medium);
}

.status-tag {
  font-size: var(--font-size-xs);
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