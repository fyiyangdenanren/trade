export interface AssetBalance {
  currency: string
  available: string
  frozen: string
  total: string
  btcValue: string
  usdtValue: string
}

export interface AssetFlow {
  id: string
  currency: string
  amount: string
  type: string
  status: string
  fromAddress: string
  toAddress: string
  txId: string
  fee: string
  createTime: number
  remark: string
}