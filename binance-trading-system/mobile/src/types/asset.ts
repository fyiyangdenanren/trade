export interface AssetBalance {
  asset: string;
  free: string;
  locked: string;
  freeze: string;
  withdrawing: string;
  ipoable: string;
  btcValuation: string;
  usdtValuation: string;
  depositEnabled: boolean;
  withdrawEnabled: boolean;
}

export interface AssetFlow {
  id: number;
  asset: string;
  type: 'DEPOSIT' | 'WITHDRAW' | 'TRADE_FEE' | 'TRANSFER' | 'REBATE';
  amount: string;
  balance: string;
  tradeId?: string;
  createdAt: string;
  remark?: string;
}