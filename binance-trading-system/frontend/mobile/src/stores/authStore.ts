import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { UserInfo } from '@/types/auth';
import { login as apiLogin, register as apiRegister, getUserProfile } from '@/api/auth';
import {
  AUTH_TOKEN_KEY,
  USER_INFO_KEY,
  API_KEY_STORAGE,
  SECRET_KEY_STORAGE,
} from '@/utils/constants';

interface AuthState {
  userInfo: UserInfo | null;
  token: string | null;
  apiKey: string | null;
  secretKey: string | null;
  isLoading: boolean;
  error: string | null;

  login: (username: string, password: string) => Promise<void>;
  register: (
    username: string,
    email: string,
    password: string,
    confirmPassword: string,
    phone?: string,
  ) => Promise<void>;
  logout: () => Promise<void>;
  loadFromStorage: () => Promise<void>;
  setApiCredentials: (apiKey: string, secretKey: string) => Promise<void>;
  clearError: () => void;
  isLoggedIn: () => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  userInfo: null,
  token: null,
  apiKey: null,
  secretKey: null,
  isLoading: false,
  error: null,

  login: async (username: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiLogin({ username, password });
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, response.token);
      await AsyncStorage.setItem(
        USER_INFO_KEY,
        JSON.stringify(response.userInfo),
      );
      set({
        token: response.token,
        userInfo: response.userInfo,
        isLoading: false,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Login failed';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  register: async (
    username: string,
    email: string,
    password: string,
    confirmPassword: string,
    phone?: string,
  ) => {
    set({ isLoading: true, error: null });
    try {
      const response = await apiRegister({
        username,
        email,
        password,
        confirmPassword,
        phone,
      });
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, response.token);
      await AsyncStorage.setItem(
        USER_INFO_KEY,
        JSON.stringify(response.userInfo),
      );
      set({
        token: response.token,
        userInfo: response.userInfo,
        isLoading: false,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Registration failed';
      set({ isLoading: false, error: message });
      throw err;
    }
  },

  logout: async () => {
    await AsyncStorage.multiRemove([
      AUTH_TOKEN_KEY,
      USER_INFO_KEY,
      API_KEY_STORAGE,
      SECRET_KEY_STORAGE,
    ]);
    set({
      token: null,
      userInfo: null,
      apiKey: null,
      secretKey: null,
      error: null,
    });
  },

  loadFromStorage: async () => {
    try {
      const [token, userInfoStr, apiKey, secretKey] = await AsyncStorage.multiGet(
        [AUTH_TOKEN_KEY, USER_INFO_KEY, API_KEY_STORAGE, SECRET_KEY_STORAGE],
      );
      const userInfo = userInfoStr[1] ? JSON.parse(userInfoStr[1]) : null;
      set({
        token: token[1],
        userInfo,
        apiKey: apiKey[1],
        secretKey: secretKey[1],
      });
    } catch {
      // Storage read failed, remain logged out
    }
  },

  setApiCredentials: async (apiKey: string, secretKey: string) => {
    await AsyncStorage.setItem(API_KEY_STORAGE, apiKey);
    await AsyncStorage.setItem(SECRET_KEY_STORAGE, secretKey);
    set({ apiKey, secretKey });
  },

  clearError: () => set({ error: null }),

  isLoggedIn: () => {
    const state = get();
    return state.token !== null && state.userInfo !== null;
  },
}));