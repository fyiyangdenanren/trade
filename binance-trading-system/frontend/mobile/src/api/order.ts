import request from './request';
import { OrderInfo, OrderRequest, TradeRecord } from '@/types/order';

export async function placeOrder(data: OrderRequest): Promise<OrderInfo> {
  return request.post('/order/place', data);
}

export async function cancelOrder(
  symbol: string,
  orderId: string,
): Promise<OrderInfo> {
  return request.delete('/order/cancel', {
    data: { symbol, orderId },
  });
}

export async function getOpenOrders(
  symbol?: string,
): Promise<OrderInfo[]> {
  return request.get('/order/open', {
    params: symbol ? { symbol } : undefined,
  });
}

export async function getOrderHistory(
  symbol?: string,
  page: number = 1,
  pageSize: number = 20,
): Promise<{ list: OrderInfo[]; total: number }> {
  return request.get('/order/history', {
    params: { symbol, page, pageSize },
  });
}

export async function getTradeHistory(
  symbol?: string,
  page: number = 1,
  pageSize: number = 20,
): Promise<{ list: TradeRecord[]; total: number }> {
  return request.get('/order/trades', {
    params: { symbol, page, pageSize },
  });
}