import request from './request';
import { LoginRequest, RegisterRequest, AuthResponse, UserInfo } from '@/types/auth';

export async function login(data: LoginRequest): Promise<AuthResponse> {
  return request.post('/user/login', data);
}

export async function register(data: RegisterRequest): Promise<AuthResponse> {
  return request.post('/user/register', data);
}

export async function getUserProfile(): Promise<UserInfo> {
  return request.get('/user/profile');
}