import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  RefreshControl,
  ListRenderItemInfo,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '@/stores/authStore';
import { OrderInfo, OrderStatus, TradeRecord as OrderTradeRecord } from '@/types/order';
import { getOpenOrders, getOrderHistory, getTradeHistory, cancelOrder } from '@/api/order';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { formatPrice, formatQuantity, formatTime } from '@/utils/format';

type TabType = 'open' | 'history' | 'trades';

const STATUS_LABELS: Record<OrderStatus, string> = {
  NEW: '新订单',
  PARTIALLY_FILLED: '部分成交',
  FILLED: '已成交',
  CANCELED: '已取消',
  PENDING_CANCEL: '取消中',
  REJECTED: '已拒绝',
  EXPIRED: '已过期',
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  NEW: colors.blue,
  PARTIALLY_FILLED: colors.yellow,
  FILLED: colors.green,
  CANCELED: colors.textSecondary,
  PENDING_CANCEL: colors.yellow,
  REJECTED: colors.red,
  EXPIRED: colors.textSecondary,
};

const OrderScreen: React.FC = () => {
  const { token } = useAuthStore();
  const [activeTab, setActiveTab] = useState<TabType>('open');
  const [openOrders, setOpenOrders] = useState<OrderInfo[]>([]);
  const [historyOrders, setHistoryOrders] = useState<OrderInfo[]>([]);
  const [tradeHistory, setTradeHistory] = useState<OrderTradeRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!token) return;
    try {
      const [open, history, trades] = await Promise.all([
        getOpenOrders(),
        getOrderHistory(undefined, 1, 50),
        getTradeHistory(undefined, 1, 50),
      ]);
      setOpenOrders(open);
      setHistoryOrders(history.list);
      setTradeHistory(trades.list);
    } catch {
      // Handle silently
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchData();
  }, [fetchData]);

  const handleCancelOrder = useCallback(
    async (order: OrderInfo) => {
      Alert.alert('取消订单', `确认取消 ${order.symbol} ${order.side} 订单?`, [
        { text: '取消', style: 'cancel' },
        {
          text: '确认',
          style: 'destructive',
          onPress: async () => {
            setCancellingId(order.orderId);
            try {
              await cancelOrder(order.symbol, order.orderId);
              setOpenOrders((prev) =>
                prev.filter((o) => o.orderId !== order.orderId),
              );
            } catch (err: unknown) {
              const message =
                err instanceof Error ? err.message : '取消失败';
              Alert.alert('错误', message);
            } finally {
              setCancellingId(null);
            }
          },
        },
      ]);
    },
    [],
  );

  const renderOrderItem = useCallback(
    ({ item }: ListRenderItemInfo<OrderInfo>) => {
      const isBuy = item.side === 'BUY';
      const statusColor = STATUS_COLORS[item.status] || colors.textSecondary;
      const statusLabel = STATUS_LABELS[item.status] || item.status;

      return (
        <TouchableOpacity
          style={styles.orderCard}
          activeOpacity={0.7}
          onLongPress={() => {
            if (activeTab === 'open') {
              handleCancelOrder(item);
            }
          }}>
          <View style={styles.orderHeader}>
            <View style={styles.orderSymbolRow}>
              <Text style={styles.orderSymbol}>{item.symbol}</Text>
              <View
                style={[
                  styles.sideBadge,
                  { backgroundColor: isBuy ? colors.green : colors.red },
                ]}>
                <Text style={styles.sideBadgeText}>
                  {isBuy ? '买' : '卖'}
                </Text>
              </View>
            </View>
            <View style={[styles.statusBadge, { borderColor: statusColor }]}>
              <Text style={[styles.statusText, { color: statusColor }]}>
                {statusLabel}
              </Text>
            </View>
          </View>

          <View style={styles.orderDetails}>
            <View style={styles.orderDetailItem}>
              <Text style={styles.detailLabel}>
                {item.type === 'LIMIT' ? '价格' : '类型'}
              </Text>
              <Text style={styles.detailValue}>
                {item.type === 'LIMIT'
                  ? formatPrice(item.price, 4)
                  : '市价'}
              </Text>
            </View>
            <View style={styles.orderDetailItem}>
              <Text style={styles.detailLabel}>数量</Text>
              <Text style={styles.detailValue}>
                {formatQuantity(item.origQty)} / {formatQuantity(item.executedQty)}
              </Text>
            </View>
            <View style={styles.orderDetailItem}>
              <Text style={styles.detailLabel}>时间</Text>
              <Text style={styles.detailValue}>
                {formatTime(item.time, 'MM-DD HH:mm')}
              </Text>
            </View>
          </View>

          {activeTab === 'open' && cancellingId === item.orderId && (
            <View style={styles.cancellingOverlay}>
              <ActivityIndicator size="small" color={colors.yellow} />
              <Text style={styles.cancellingText}>取消中...</Text>
            </View>
          )}
        </TouchableOpacity>
      );
    },
    [activeTab, cancellingId, handleCancelOrder],
  );

  const renderTradeItem = useCallback(
    ({ item }: ListRenderItemInfo<OrderTradeRecord>) => {
      const isBuy = item.isBuyer;
      return (
        <View style={styles.tradeCard}>
          <View style={styles.tradeHeader}>
            <Text style={styles.tradeSymbol}>{item.symbol}</Text>
            <View
              style={[
                styles.sideBadge,
                { backgroundColor: isBuy ? colors.green : colors.red },
              ]}>
              <Text style={styles.sideBadgeText}>
                {isBuy ? '买' : '卖'}
              </Text>
            </View>
          </View>
          <View style={styles.tradeDetails}>
            <View style={styles.orderDetailItem}>
              <Text style={styles.detailLabel}>价格</Text>
              <Text style={styles.detailValue}>
                {formatPrice(item.price, 4)}
              </Text>
            </View>
            <View style={styles.orderDetailItem}>
              <Text style={styles.detailLabel}>数量</Text>
              <Text style={styles.detailValue}>
                {formatQuantity(item.qty)}
              </Text>
            </View>
            <View style={styles.orderDetailItem}>
              <Text style={styles.detailLabel}>时间</Text>
              <Text style={styles.detailValue}>
                {formatTime(item.time, 'MM-DD HH:mm')}
              </Text>
            </View>
          </View>
        </View>
      );
    },
    [],
  );

  const keyExtractor = useCallback(
    (item: OrderInfo | OrderTradeRecord) =>
      'orderId' in item ? item.orderId : String(item.id),
    [],
  );

  const tabs: { key: TabType; label: string }[] = [
    { key: 'open', label: '当前订单' },
    { key: 'history', label: '历史订单' },
    { key: 'trades', label: '成交记录' },
  ];

  const currentData: (OrderInfo | OrderTradeRecord)[] =
    activeTab === 'trades'
      ? tradeHistory
      : activeTab === 'open'
      ? openOrders
      : historyOrders;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>订单</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabRow}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tab,
              activeTab === tab.key && styles.tabActive,
            ]}
            onPress={() => setActiveTab(tab.key)}>
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.yellow} />
        </View>
      ) : currentData.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>暂无记录</Text>
        </View>
      ) : (
        <FlatList
          data={currentData}
          renderItem={
            activeTab === 'trades'
              ? renderTradeItem
              : renderOrderItem
          }
          keyExtractor={keyExtractor}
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
  tabRow: {
    flexDirection: 'row',
    backgroundColor: colors.bgSecondary,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.yellow,
  },
  tabText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  tabTextActive: {
    color: colors.yellow,
    fontWeight: '600',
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
    paddingVertical: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  orderCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 10,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  orderSymbolRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  orderSymbol: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginRight: spacing.sm,
  },
  sideBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: 3,
  },
  sideBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  statusBadge: {
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  orderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  orderDetailItem: {
    alignItems: 'center',
  },
  detailLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    marginBottom: 2,
  },
  detailValue: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
  cancellingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancellingText: {
    color: colors.yellow,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  tradeCard: {
    backgroundColor: colors.bgSecondary,
    borderRadius: 10,
    padding: spacing.lg,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tradeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  tradeSymbol: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginRight: spacing.sm,
  },
  tradeDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

export default OrderScreen;