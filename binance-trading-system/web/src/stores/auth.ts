import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { UserInfo } from '@/types/auth'
import { login as loginApi, register as registerApi, getUserProfile } from '@/api/auth'
import { TOKEN_KEY, USER_INFO_KEY, API_KEY_STORAGE_KEY, SECRET_KEY_STORAGE_KEY } from '@/utils/constants'

export const useAuthStore = defineStore('auth', () => {
  const userInfo = ref<UserInfo | null>(null)
  const token = ref<string>('')
  const apiKey = ref<string>('')
  const secretKey = ref<string>('')

  const isLoggedIn = computed(() => !!token.value)

  function loadFromStorage() {
    const storedToken = localStorage.getItem(TOKEN_KEY)
    const storedUserInfo = localStorage.getItem(USER_INFO_KEY)
    const storedApiKey = localStorage.getItem(API_KEY_STORAGE_KEY)
    const storedSecretKey = localStorage.getItem(SECRET_KEY_STORAGE_KEY)

    if (storedToken) {
      token.value = storedToken
    }
    if (storedUserInfo) {
      try {
        userInfo.value = JSON.parse(storedUserInfo)
      } catch {
        localStorage.removeItem(USER_INFO_KEY)
      }
    }
    if (storedApiKey) {
      apiKey.value = storedApiKey
    }
    if (storedSecretKey) {
      secretKey.value = storedSecretKey
    }
  }

  async function login(username: string, password: string) {
    const response = await loginApi({ username, password })
    token.value = response.token
    userInfo.value = response.userInfo

    localStorage.setItem(TOKEN_KEY, response.token)
    localStorage.setItem(USER_INFO_KEY, JSON.stringify(response.userInfo))

    return response
  }

  async function register(
    username: string,
    email: string,
    phone: string,
    password: string
  ) {
    const response = await registerApi({ username, email, phone, password })
    token.value = response.token
    userInfo.value = response.userInfo

    localStorage.setItem(TOKEN_KEY, response.token)
    localStorage.setItem(USER_INFO_KEY, JSON.stringify(response.userInfo))

    return response
  }

  async function fetchUserProfile() {
    const profile = await getUserProfile()
    userInfo.value = profile
    localStorage.setItem(USER_INFO_KEY, JSON.stringify(profile))
    return profile
  }

  function logout() {
    token.value = ''
    userInfo.value = null
    apiKey.value = ''
    secretKey.value = ''

    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_INFO_KEY)
    localStorage.removeItem(API_KEY_STORAGE_KEY)
    localStorage.removeItem(SECRET_KEY_STORAGE_KEY)
  }

  function setApiCredentials(key: string, secret: string) {
    apiKey.value = key
    secretKey.value = secret
    localStorage.setItem(API_KEY_STORAGE_KEY, key)
    localStorage.setItem(SECRET_KEY_STORAGE_KEY, secret)
  }

  return {
    userInfo,
    token,
    apiKey,
    secretKey,
    isLoggedIn,
    loadFromStorage,
    login,
    register,
    fetchUserProfile,
    logout,
    setApiCredentials,
  }
})