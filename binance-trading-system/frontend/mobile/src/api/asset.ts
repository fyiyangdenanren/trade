import request from './request';
import { AssetBalance, AssetFlow } from '@/types/asset';

export async function getBalances(): Promise<AssetBalance[]> {
  return request.get('/asset/balances');
}

export async function getAssetFlow(
  asset?: string,
  page: number = 1,
  pageSize: number = 20,
): Promise<{ list: AssetFlow[]; total: number }> {
  return request.get('/asset/flow', {
    params: { asset, page, pageSize },
  });
}