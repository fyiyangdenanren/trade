export interface LoginRequest {
  username: string
  password: string
}

export interface RegisterRequest {
  username: string
  email: string
  phone: string
  password: string
}

export interface UserInfo {
  id: number
  username: string
  email: string
  phone: string
  avatar: string
  status: number
  createTime: string
}

export interface AuthResponse {
  token: string
  userInfo: UserInfo
}