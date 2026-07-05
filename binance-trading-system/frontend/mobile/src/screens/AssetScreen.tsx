import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ListRenderItemInfo,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/authStore';
import { AssetBalance } from '@/types/asset';
import { getBalances } from '@/api/asset';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { formatCurrency } from '@/utils/format';
import Big from 'big.js';

const AssetScreen: React.FC = () => {
  const { token } = useAuthStore();
  const [balances, setBalances] = useState<AssetBalance[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchBalances = useCallback(async () => {
    if (!token) return;
    try {
      const data = await getBalances();
      const filtered = data.filter(
        (b) =>
          parseFloat(b.free) > 0 || parseFloat(b.locked) > 0,
      );
      setBalances(filtered);
    } catch {
      // Handle error silently
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchBalances();
  }, [fetchBalances]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchBalances();
  }, [fetchBalances]);

  const totalUSDT = balances.reduce((sum, b) => {
    try {
      return new Big(sum).plus(b.usdtValuation || '0').toFixed(2);
    } catch {
      return sum;
    }
  }, '0.00');

  const totalBTC = balances.reduce((sum, b) => {
    try {
      return new Big(sum).plus(b.btcValuation || '0').toFixed(8);
    } catch {
      return sum;
    }
  }, '0.00000000');

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<AssetBalance>) => {
      const total = new Big(item.free).plus(item.locked).toString();
      return (
        <View style={styles.itemCard}>
          <View style={styles.itemRow}>
            <View style={styles.assetIcon}>
              <Text style={styles.assetIconText}>
                {item.asset.charAt(0)}
              </Text>
            </View>
            <View style={styles.assetInfo}>
              <Text style={styles.assetName}>{item.asset}</Text>
              <Text style={styles.assetTotal}>
                {formatCurrency(total, 8)}
              </Text>
            </View>
            <View style={styles.assetValues}>
              <Text style={styles.usdtValue}>
                ≈ {formatCurrency(item.usdtValuation)} USDT
              </Text>
              <Text style={styles.btcValue}>
                ≈ {formatCurrency(item.btcValuation, 8)} BTC
              </Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>可用</Text>
              <Text style={styles.detailValue}>
                {formatCurrency(item.free, 8)}
              </Text>
            </View>
            <View style={styles.detailItem}>
              <Text style={styles.detailLabel}>冻结</Text>
              <Text style={styles.detailValue}>
                {formatCurrency(item.locked, 8)}
              </Text>
            </View>
          </View>
        </View>
      );
    },
    [],
  );

  const keyExtractor = useCallback((item: AssetBalance) => item.asset, []);

  const getItemLayout = useCallback(
    (_data: ArrayLike<AssetBalance> | null | undefined, index: number) => ({
      length: 100,
      offset: 100 * index,
      index,
    }),
    [],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>资产</Text>
      </View>

      {/* Total Valuation Card */}
      <View style={styles.totalCard}>
        <Text style={styles.totalLabel}>总资产估值</Text>
        <Text style={styles.totalUSDT}>$ {totalUSDT}</Text>
        <Text style={styles.totalBTC}>≈ {totalBTC} BTC</Text>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.yellow} />
        </View>
      ) : balances.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>暂无资产记录</Text>
        </View>
      ) : (
        <FlatList
          data={balances}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          getItemLayout={getItemLayout}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colors.yellow}
              colors={[colors.yellow]}
              progressBackgroundColor={colors.bgSecondary}
            />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  totalCard: {
    backgroundColor: colors.bgSecondary,
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    borderRadius: 12,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  totalLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    marginBottom: spacing.sm,
  },
  totalUSDT: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    fontFamily: 'monospace',
    marginBottom: spacing.xs,
  },
  totalBTC: {
    color: colors.yellow,
    fontSize: 13,
    fontFamily: 'monospace',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  itemCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 10,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  assetIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.yellow,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  assetIconText: {
    color: colors.bgPrimary,
    fontSize: 16,
    fontWeight: '800',
  },
  assetInfo: {
    flex: 1,
  },
  assetName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  assetTotal: {
    color: colors.textSecondary,
    fontSize: 12,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  assetValues: {
    alignItems: 'flex-end',
  },
  usdtValue: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  btcValue: {
    color: colors.textSecondary,
    fontSize: 11,
    fontFamily: 'monospace',
    marginTop: 2,
  },
  detailRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  detailItem: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  detailValue: {
    color: colors.textPrimary,
    fontSize: 12,
    fontFamily: 'monospace',
  },
});

export default AssetScreen;