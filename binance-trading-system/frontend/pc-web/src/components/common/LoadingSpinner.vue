<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: string
    color?: string
  }>(),
  {
    size: '24px',
    color: 'var(--color-blue)',
  }
)
</script>

<template>
  <div class="loading-spinner" :style="{ width: size, height: size }">
    <div
      class="spinner"
      :style="{
        width: size,
        height: size,
        borderColor: 'var(--color-bg-tertiary)',
        borderTopColor: color,
      }"
    />
  </div>
</template>

<style scoped>
.loading-spinner {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.spinner {
  border-radius: 50%;
  border-style: solid;
  border-width: 2px;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>