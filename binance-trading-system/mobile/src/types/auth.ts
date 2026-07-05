export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword: string;
}

export interface UserInfo {
  id: number;
  username: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  status: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  expiresIn: number;
  userInfo: UserInfo;
}