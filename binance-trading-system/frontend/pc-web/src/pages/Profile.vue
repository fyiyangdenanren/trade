<script setup lang="ts">
import { ref, reactive } from 'vue'
import AppLayout from '@/components/layout/AppLayout.vue'
import { useAuthStore } from '@/stores/auth'
import { formatDate } from '@/utils/format'

const authStore = useAuthStore()

const apiForm = reactive({
  apiKey: authStore.apiKey || '',
  secretKey: authStore.secretKey || '',
})

const saved = ref(false)
const saving = ref(false)

function saveApiCredentials() {
  if (!apiForm.apiKey.trim() || !apiForm.secretKey.trim()) return

  saving.value = true
  authStore.setApiCredentials(apiForm.apiKey, apiForm.secretKey)
  saved.value = true
  saving.value = false

  setTimeout(() => {
    saved.value = false
  }, 3000)
}
</script>

<template>
  <AppLayout>
    <div class="profile-page">
      <div class="page-header">
        <h1 class="page-title">个人中心</h1>
      </div>

      <div class="profile-grid">
        <!-- User Info Card -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">账户信息</h2>
          </div>
          <div class="card-body" v-if="authStore.userInfo">
            <div class="user-avatar">
              <span class="avatar-text">
                {{ authStore.userInfo.username?.charAt(0)?.toUpperCase() || 'U' }}
              </span>
            </div>
            <div class="info-grid">
              <div class="info-item">
                <span class="info-label">用户名</span>
                <span class="info-value">{{ authStore.userInfo.username }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">邮箱</span>
                <span class="info-value">{{ authStore.userInfo.email || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">手机号</span>
                <span class="info-value">{{ authStore.userInfo.phone || '-' }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">注册时间</span>
                <span class="info-value">{{ formatDate(Number(authStore.userInfo.createTime)) }}</span>
              </div>
              <div class="info-item">
                <span class="info-label">账户ID</span>
                <span class="info-value">{{ authStore.userInfo.id }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- API Key Management -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">API 管理</h2>
          </div>
          <div class="card-body">
            <div class="form-group">
              <label class="form-label">API Key</label>
              <input
                v-model="apiForm.apiKey"
                type="text"
                class="form-input"
                placeholder="请输入 API Key"
              />
            </div>
            <div class="form-group">
              <label class="form-label">Secret Key</label>
              <input
                v-model="apiForm.secretKey"
                type="password"
                class="form-input"
                placeholder="请输入 Secret Key"
              />
            </div>
            <div class="form-actions">
              <button
                class="save-btn"
                @click="saveApiCredentials"
                :disabled="saving"
              >
                {{ saving ? '保存中...' : '保存' }}
              </button>
              <span class="save-success" v-if="saved">保存成功!</span>
            </div>
          </div>
        </div>

        <!-- Security Settings -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">安全设置</h2>
          </div>
          <div class="card-body">
            <div class="security-list">
              <div class="security-item">
                <div class="security-info">
                  <span class="security-label">登录密码</span>
                  <span class="security-desc">用于账户登录的密码</span>
                </div>
                <button class="action-btn">修改</button>
              </div>
              <div class="security-item">
                <div class="security-info">
                  <span class="security-label">资金密码</span>
                  <span class="security-desc">用于提现和敏感操作的密码</span>
                </div>
                <button class="action-btn">设置</button>
              </div>
              <div class="security-item">
                <div class="security-info">
                  <span class="security-label">两步验证</span>
                  <span class="security-desc">Google Authenticator / 短信验证</span>
                </div>
                <button class="action-btn">启用</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </AppLayout>
</template>

<style scoped>
.profile-page {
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

.profile-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-xl);
  max-width: 900px;
}

.card {
  background-color: var(--color-bg-secondary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.card-header {
  padding: var(--spacing-lg) var(--spacing-xl);
  border-bottom: 1px solid var(--color-border);
}

.card-title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.card-body {
  padding: var(--spacing-xl);
}

.user-avatar {
  display: flex;
  justify-content: center;
  margin-bottom: var(--spacing-xl);
}

.avatar-text {
  width: 80px;
  height: 80px;
  border-radius: var(--radius-full);
  background-color: var(--color-yellow);
  color: var(--color-bg-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-4xl);
  font-weight: var(--font-weight-bold);
}

.info-grid {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-sm) 0;
  border-bottom: 1px solid var(--color-border);
}

.info-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.info-value {
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-medium);
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  margin-bottom: var(--spacing-lg);
}

.form-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.form-input {
  padding: 10px 12px;
  background-color: var(--color-bg-tertiary);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--font-size-md);
  color: var(--color-text-primary);
  transition: border-color var(--transition-fast);
}

.form-input::placeholder {
  color: var(--color-text-tertiary);
}

.form-input:focus {
  border-color: var(--color-yellow);
  outline: none;
}

.form-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

.save-btn {
  padding: var(--spacing-sm) var(--spacing-xl);
  background-color: var(--color-yellow);
  color: var(--color-bg-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
  cursor: pointer;
}

.save-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.save-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.save-success {
  font-size: var(--font-size-sm);
  color: var(--color-green);
}

.security-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.security-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md) 0;
  border-bottom: 1px solid var(--color-border);
}

.security-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.security-label {
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-medium);
}

.security-desc {
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
}

.action-btn {
  padding: var(--spacing-xs) var(--spacing-lg);
  font-size: var(--font-size-sm);
  color: var(--color-blue);
  background-color: var(--color-blue-bg);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
  cursor: pointer;
}

.action-btn:hover {
  background-color: var(--color-blue);
  color: #fff;
}
</style>