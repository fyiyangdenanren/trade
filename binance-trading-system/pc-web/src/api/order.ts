import request from './request'
import type { OrderInfo, OrderRequest, TradeRecord } from '@/types/order'

export interface OrderHistoryParams {
  symbol?: string
  page?: number
  pageSize?: number
  startTime?: number
  endTime?: number
}

export interface TradeHistoryParams {
  symbol?: string
  page?: number
  pageSize?: number
  startTime?: number
  endTime?: number
}

export function placeOrder(data: OrderRequest): Promise<OrderInfo> {
  return request.post('/api/order/place', data)
}

export function cancelOrder(orderId: string): Promise<void> {
  return request.delete(`/api/order/cancel/${orderId}`)
}

export function getOpenOrders(): Promise<OrderInfo[]> {
  return request.get('/api/order/open')
}

export function getOrderHistory(params: OrderHistoryParams = {}): Promise<OrderInfo[]> {
  return request.get('/api/order/history', { params })
}

export function getOrderDetail(orderId: string): Promise<OrderInfo> {
  return request.get(`/api/order/detail/${orderId}`)
}

export function getTradeHistory(params: TradeHistoryParams = {}): Promise<TradeRecord[]> {
  return request.get('/api/order/trades', { params })
}