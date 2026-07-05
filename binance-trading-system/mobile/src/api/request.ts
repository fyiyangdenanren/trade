import axios, { AxiosInstance, InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL, AUTH_TOKEN_KEY } from '@/utils/constants';
import { generateSignature } from '@/utils/signature';
import { installMockAdapter } from '@/mock/adapter';

const request: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 安装 Mock 适配器 — 拦截所有 API 请求返回模拟数据
installMockAdapter(request);

// Request interceptor
request.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    // Add JWT token if available
    const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Add API key if available
    const apiKey = await AsyncStorage.getItem('api_key');
    if (apiKey && config.headers) {
      config.headers['X-API-KEY'] = apiKey;
    }

    // Add signature for signed endpoints
    if (config.method === 'post' || config.method === 'delete') {
      const secretKey = await AsyncStorage.getItem('secret_key');
      if (secretKey && config.data) {
        const timestamp = Date.now();
        const payload =
          typeof config.data === 'string'
            ? config.data
            : JSON.stringify(config.data);
        const signature = generateSignature(
          `timestamp=${timestamp}&payload=${payload}`,
          secretKey,
        );
        if (config.headers) {
          config.headers['X-SIGNATURE'] = signature;
          config.headers['X-TIMESTAMP'] = String(timestamp);
        }
      }
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

// Response interceptor
request.interceptors.response.use(
  (response: AxiosResponse) => {
    // Extract data from standard response wrapper
    const data = response.data;
    if (data && data.code !== undefined) {
      if (data.code === 200 || data.code === 0) {
        return data.data;
      }
      return Promise.reject(new Error(data.message || 'Request failed'));
    }
    return data;
  },
  async (error) => {
    if (error.response?.status === 401) {
      // Clear auth data on 401
      await AsyncStorage.multiRemove([
        AUTH_TOKEN_KEY,
        'user_info',
        'api_key',
        'secret_key',
      ]);
    }
    return Promise.reject(error);
  },
);

export default request;