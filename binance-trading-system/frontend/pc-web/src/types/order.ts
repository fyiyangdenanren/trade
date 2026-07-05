export type OrderSide = 'BUY' | 'SELL'

export type OrderType = 'LIMIT' | 'MARKET'

export type OrderStatus =
  | 'NEW'
  | 'PARTIALLY_FILLED'
  | 'FILLED'
  | 'CANCELED'
  | 'PENDING_CANCEL'
  | 'REJECTED'
  | 'EXPIRED'

export interface OrderInfo {
  orderId: string
  symbol: string
  side: OrderSide
  type: OrderType
  price: string
  origQty: string
  executedQty: string
  cummulativeQuoteQty: string
  status: OrderStatus
  timeInForce: string
  clientOrderId: string
  transactTime: number
  createTime: number
  updateTime: number
}

export interface OrderRequest {
  symbol: string
  side: OrderSide
  type: OrderType
  price?: string
  quantity: string
  timeInForce?: string
  clientOrderId?: string
}

export interface TradeRecord {
  id: string
  orderId: string
  symbol: string
  side: OrderSide
  price: string
  quantity: string
  quoteQty: string
  commission: string
  commissionAsset: string
  time: number
  isBuyer: boolean
}