import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { API_BASE_URL, TOKEN_KEY } from '@/utils/constants'
import { generateSignature } from '@/utils/signature'

const request = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor: inject JWT, API key, signature headers
request.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // Inject JWT token
    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Inject API key and signature for authenticated endpoints
    const apiKey = localStorage.getItem('binance_api_key')
    const secretKey = localStorage.getItem('binance_secret_key')

    if (apiKey && secretKey) {
      config.headers['X-API-KEY'] = apiKey
      const timestamp = Date.now().toString()
      config.headers['X-TIMESTAMP'] = timestamp

      // Generate signature for the request
      const queryString = config.params
        ? new URLSearchParams(config.params).toString()
        : ''
      const bodyString = config.data ? JSON.stringify(config.data) : ''
      const signData = `${timestamp}${config.method?.toUpperCase() || 'GET'}${config.url}${queryString}${bodyString}`
      const signature = await generateSignature(secretKey, signData)
      config.headers['X-SIGNATURE'] = signature
    }

    return config
  },
  (error: AxiosError) => {
    return Promise.reject(error)
  }
)

// Response interceptor: handle 401, extract data
request.interceptors.response.use(
  (response) => {
    // Extract data from response
    const data = response.data
    if (data.code !== undefined) {
      if (data.code === 0 || data.code === 200) {
        return data.data !== undefined ? data.data : data
      } else {
        return Promise.reject(new Error(data.message || '请求失败'))
      }
    }
    return data
  },
  (error: AxiosError) => {
    if (error.response) {
      const status = error.response.status
      switch (status) {
        case 401:
          // Clear auth state and redirect to login
          localStorage.removeItem(TOKEN_KEY)
          localStorage.removeItem('binance_user_info')
          window.location.href = '/login'
          break
        case 403:
          console.error('权限不足')
          break
        case 500:
          console.error('服务器错误')
          break
        default:
          console.error(`请求错误: ${status}`)
      }
    } else if (error.code === 'ECONNABORTED') {
      console.error('请求超时')
    }
    return Promise.reject(error)
  }
)

export default request