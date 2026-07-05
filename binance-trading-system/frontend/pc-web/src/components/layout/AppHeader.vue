<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useMarketStore } from '@/stores/market'
import { SYMBOLS } from '@/utils/constants'
import { formatPrice, formatPercent } from '@/utils/format'
import Big from 'big.js'

defineEmits<{
  'toggle-sidebar': []
}>()

const router = useRouter()
const authStore = useAuthStore()
const marketStore = useMarketStore()

const searchQuery = ref('')
const showDropdown = ref(false)
const showUserMenu = ref(false)

const filteredSymbols = computed(() => {
  if (!searchQuery.value) return SYMBOLS.slice(0, 8)
  const q = searchQuery.value.toUpperCase()
  return SYMBOLS.filter((s) => s.includes(q)).slice(0, 8)
})

function selectSymbol(symbol: string) {
  marketStore.setSymbol(symbol)
  searchQuery.value = ''
  showDropdown.value = false
  router.push(`/trade/${symbol}`)
}

function goTo(path: string) {
  showUserMenu.value = false
  router.push(path)
}

function handleLogout() {
  authStore.logout()
  router.push('/login')
}

const tickerEntries = computed(() => {
  return SYMBOLS.slice(0, 20).map((symbol) => {
    const ticker = marketStore.tickerMap[symbol]
    return ticker ? { symbol, ticker } : null
  }).filter(Boolean) as { symbol: string; ticker: ReturnType<typeof marketStore.tickerMap[string]> }[]
})
</script>

<template>
  <header class="app-header">
    <div class="header-left">
      <button class="toggle-btn" @click="$emit('toggle-sidebar')">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12h18M3 6h18M3 18h18" />
        </svg>
      </button>
      <div class="logo">
        <span class="logo-text">Binance</span>
        <span class="logo-sub">Trading</span>
      </div>
    </div>

    <div class="header-center">
      <!-- Ticker Bar -->
      <div class="ticker-bar" v-if="tickerEntries.length > 0">
        <div
          v-for="entry in tickerEntries"
          :key="entry.symbol"
          class="ticker-item cursor-pointer"
          @click="selectSymbol(entry.symbol)"
        >
          <span class="ticker-symbol">{{ entry.symbol }}</span>
          <span class="ticker-price">{{ formatPrice(entry.ticker.lastPrice, 2) }}</span>
          <span
            class="ticker-change"
            :class="new Big(entry.ticker.priceChange).gte(0) ? 'text-green' : 'text-red'"
          >
            {{ formatPercent(entry.ticker.priceChangePercent) }}
          </span>
        </div>
      </div>
    </div>

    <div class="header-right">
      <div class="nav-links">
        <router-link to="/trade" class="nav-link">交易</router-link>
        <router-link to="/assets" class="nav-link">资产</router-link>
        <router-link to="/orders" class="nav-link">订单</router-link>
      </div>

      <div class="user-menu" @click="showUserMenu = !showUserMenu">
        <div class="avatar">
          {{ authStore.userInfo?.username?.charAt(0)?.toUpperCase() || 'U' }}
        </div>
        <span class="username">{{ authStore.userInfo?.username || '用户' }}</span>
        <div class="user-dropdown" v-if="showUserMenu">
          <div class="dropdown-item" @click="goTo('/profile')">个人中心</div>
          <div class="dropdown-item" @click="goTo('/assets')">资产管理</div>
          <div class="dropdown-divider"></div>
          <div class="dropdown-item" @click="handleLogout">退出登录</div>
        </div>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: var(--header-height);
  padding: 0 var(--spacing-md);
  background-color: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
  gap: var(--spacing-md);
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  flex-shrink: 0;
}

.toggle-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-md);
  color: var(--color-text-secondary);
  transition: all var(--transition-fast);
}

.toggle-btn:hover {
  background-color: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.logo {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-xs);
}

.logo-text {
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-yellow);
}

.logo-sub {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.header-center {
  flex: 1;
  overflow: hidden;
  min-width: 0;
}

.ticker-bar {
  display: flex;
  gap: var(--spacing-lg);
  overflow-x: auto;
  white-space: nowrap;
  padding: var(--spacing-xs) 0;
  scrollbar-width: none;
}

.ticker-bar::-webkit-scrollbar {
  display: none;
}

.ticker-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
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

.header-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-lg);
  flex-shrink: 0;
}

.nav-links {
  display: flex;
  gap: var(--spacing-lg);
}

.nav-link {
  font-size: var(--font-size-md);
  color: var(--color-text-secondary);
  transition: color var(--transition-fast);
  padding: var(--spacing-xs) 0;
}

.nav-link:hover,
.nav-link.router-link-active {
  color: var(--color-text-primary);
}

.user-menu {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  cursor: pointer;
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--radius-md);
  transition: background-color var(--transition-fast);
}

.user-menu:hover {
  background-color: var(--color-bg-hover);
}

.avatar {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-full);
  background-color: var(--color-yellow);
  color: var(--color-bg-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-bold);
}

.username {
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.user-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: var(--spacing-sm);
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  min-width: 160px;
  z-index: 200;
  overflow: hidden;
}

.dropdown-item {
  padding: var(--spacing-sm) var(--spacing-lg);
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  cursor: pointer;
  transition: background-color var(--transition-fast);
}

.dropdown-item:hover {
  background-color: var(--color-bg-hover);
}

.dropdown-divider {
  height: 1px;
  background-color: var(--color-border);
  margin: var(--spacing-xs) 0;
}
</style>