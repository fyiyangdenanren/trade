<script setup lang="ts">
import { ref } from 'vue'
import AppHeader from './AppHeader.vue'
import AppSidebar from './AppSidebar.vue'

const sidebarCollapsed = ref(false)

function toggleSidebar() {
  sidebarCollapsed.value = !sidebarCollapsed.value
}
</script>

<template>
  <div class="app-layout" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
    <AppHeader class="app-header" @toggle-sidebar="toggleSidebar" />
    <div class="app-body">
      <AppSidebar
        class="app-sidebar"
        :collapsed="sidebarCollapsed"
        @toggle="toggleSidebar"
      />
      <main class="app-main">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: grid;
  grid-template-rows: var(--header-height) 1fr;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.app-header {
  grid-row: 1;
  z-index: 100;
}

.app-body {
  grid-row: 2;
  display: flex;
  overflow: hidden;
}

.app-sidebar {
  flex-shrink: 0;
  width: var(--sidebar-width);
  transition: width var(--transition-normal);
  overflow: hidden;
}

.sidebar-collapsed .app-sidebar {
  width: var(--sidebar-collapsed-width);
}

.app-main {
  flex: 1;
  overflow: hidden;
  min-width: 0;
}
</style>