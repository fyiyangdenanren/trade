import request from './request'
import type { LoginRequest, RegisterRequest, AuthResponse, UserInfo } from '@/types/auth'

export function login(data: LoginRequest): Promise<AuthResponse> {
  return request.post('/api/auth/login', data)
}

export function register(data: RegisterRequest): Promise<AuthResponse> {
  return request.post('/api/auth/register', data)
}

export function getUserProfile(): Promise<UserInfo> {
  return request.get('/api/user/profile')
}