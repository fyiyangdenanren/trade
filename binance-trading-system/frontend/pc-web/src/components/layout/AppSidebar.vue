<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { getBalances } from '@/api/asset'
import { formatPrice } from '@/utils/format'
import type { AssetBalance } from '@/types/asset'

defineProps<{
  collapsed: boolean
}>()

defineEmits<{
  toggle: []
}>()

const balances = ref<AssetBalance[]>([])
const loading = ref(false)

onMounted(async () => {
  try {
    loading.value = true
    balances.value = await getBalances()
  } catch (error) {
    console.error('Failed to load balances:', error)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <aside class="app-sidebar">
    <div class="sidebar-header">
      <span class="sidebar-title" v-if="!collapsed">资产</span>
      <button class="toggle-btn" @click="$emit('toggle')">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          :style="{ transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)' }"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
    </div>

    <div class="balance-list" v-if="!collapsed">
      <div v-if="loading" class="loading-text">加载中...</div>
      <div v-else-if="balances.length === 0" class="empty-text">暂无资产</div>
      <div
        v-for="balance in balances"
        :key="balance.currency"
        class="balance-item"
      >
        <div class="balance-header">
          <span class="currency">{{ balance.currency }}</span>
          <span class="total">{{ formatPrice(balance.total, 4) }}</span>
        </div>
        <div class="balance-detail">
          <span class="available">可用: {{ formatPrice(balance.available, 4) }}</span>
          <span class="frozen" v-if="balance.frozen !== '0'">冻结: {{ formatPrice(balance.frozen, 4) }}</span>
        </div>
      </div>
    </div>

    <div class="collapsed-view" v-else>
      <div class="mini-icon" v-for="b in balances.slice(0, 5)" :key="b.currency" :title="`${b.currency}: ${b.total}`">
        {{ b.currency.slice(0, 3) }}
      </div>
    </div>
  </aside>
</template>

<style scoped>
.app-sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--color-bg-secondary);
  border-right: 1px solid var(--color-border);
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-sm) var(--spacing-md);
  height: 36px;
  border-bottom: 1px solid var(--color-border);
}

.sidebar-title {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
  text-transform: uppercase;
}

.toggle-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  transition: all var(--transition-fast);
}

.toggle-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.balance-list {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-sm) 0;
}

.loading-text,
.empty-text {
  padding: var(--spacing-lg);
  text-align: center;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.balance-item {
  padding: var(--spacing-sm) var(--spacing-md);
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

.balance-item:hover {
  background-color: var(--color-bg-hover);
}

.balance-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.currency {
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
}

.total {
  font-size: var(--font-size-sm);
  font-variant-numeric: tabular-nums;
  color: var(--color-text-primary);
}

.balance-detail {
  display: flex;
  gap: var(--spacing-sm);
  margin-top: 2px;
}

.available,
.frozen {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.collapsed-view {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--spacing-sm) 0;
  gap: var(--spacing-sm);
}

.mini-icon {
  font-size: 10px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-secondary);
  padding: 2px 4px;
  border-radius: var(--radius-sm);
  background-color: var(--color-bg-tertiary);
}
</style>