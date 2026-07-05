import request from './request'
import type { AssetBalance, AssetFlow } from '@/types/asset'

export interface AssetFlowParams {
  currency?: string
  page?: number
  pageSize?: number
  startTime?: number
  endTime?: number
}

export function getBalances(): Promise<AssetBalance[]> {
  return request.get('/api/asset/balances')
}

export function getAssetFlow(params: AssetFlowParams = {}): Promise<AssetFlow[]> {
  return request.get('/api/asset/flow', { params })
}