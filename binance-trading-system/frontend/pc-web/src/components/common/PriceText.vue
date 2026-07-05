<script setup lang="ts">
import { computed } from 'vue'
import Big from 'big.js'

const props = withDefaults(
  defineProps<{
    price: string | number
    decimals?: number
    prefix?: string
    suffix?: string
    compareTo?: string | number
  }>(),
  {
    decimals: 2,
    prefix: '',
    suffix: '',
    compareTo: '',
  }
)

const displayPrice = computed(() => {
  try {
    return new Big(props.price).toFixed(props.decimals)
  } catch {
    return String(props.price)
  }
})

const priceColor = computed(() => {
  if (!props.compareTo) {
    return 'var(--color-text-primary)'
  }
  try {
    const current = new Big(props.price)
    const compare = new Big(props.compareTo)
    if (current.gt(compare)) return 'var(--color-green)'
    if (current.lt(compare)) return 'var(--color-red)'
    return 'var(--color-text-primary)'
  } catch {
    return 'var(--color-text-primary)'
  }
})
</script>

<template>
  <span class="price-text" :style="{ color: priceColor }">
    {{ prefix }}<span class="price-value">{{ displayPrice }}</span>{{ suffix }}
  </span>
</template>

<style scoped>
.price-text {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.price-value {
  font-weight: var(--font-weight-medium);
}
</style>