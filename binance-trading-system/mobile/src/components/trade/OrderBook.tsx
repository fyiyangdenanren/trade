import React, { useMemo } from 'react';
import { View, Text, FlatList, StyleSheet, ListRenderItemInfo } from 'react-native';
import Big from 'big.js';
import { useDepth } from '@/hooks/useDepth';
import { DepthLevel } from '@/types/market';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { formatPrice, formatQuantity } from '@/utils/format';

const ROWS = 10;

const OrderBook: React.FC = () => {
  const { depthData } = useDepth();

  const { askRows, bidRows, maxAskQty, maxBidQty } = useMemo(() => {
    if (!depthData) {
      return { askRows: [], bidRows: [], maxAskQty: 0, maxBidQty: 0 };
    }

    const asks = depthData.asks.slice(0, ROWS);
    const bids = depthData.bids.slice(0, ROWS);

    let maxA = 0;
    let maxB = 0;
    asks.forEach((a) => {
      maxA = Math.max(maxA, parseFloat(a.quantity));
    });
    bids.forEach((b) => {
      maxB = Math.max(maxB, parseFloat(b.quantity));
    });

    const cumulativeAsks = calcCumulative(asks, 'asks');
    const cumulativeBids = calcCumulative(bids, 'bids');

    return {
      askRows: asks.reverse().map((a, i) => ({
        ...a,
        cumulative: cumulativeAsks[asks.length - 1 - i],
      })),
      bidRows: bids.map((b, i) => ({
        ...b,
        cumulative: cumulativeBids[i],
      })),
      maxAskQty: maxA,
      maxBidQty: maxB,
    };
  }, [depthData]);

  if (!depthData) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>加载订单簿...</Text>
      </View>
    );
  }

  const renderAskItem = ({ item, index }: ListRenderItemInfo<DepthLevel & { cumulative: string }>) => {
    const bgRatio = maxAskQty > 0 ? parseFloat(item.quantity) / maxAskQty : 0;
    return (
      <View style={styles.row}>
        <View
          style={[
            styles.bgBar,
            {
              width: `${Math.max(bgRatio * 100, 2)}%`,
              backgroundColor: colors.red,
            },
          ]}
        />
        <Text style={[styles.priceText, styles.askPrice]}>{formatPrice(item.price, 4)}</Text>
        <Text style={styles.qtyText}>{formatQuantity(item.quantity)}</Text>
        <Text style={styles.cumulativeText}>{formatQuantity(item.cumulative)}</Text>
      </View>
    );
  };

  const renderBidItem = ({ item, index }: ListRenderItemInfo<DepthLevel & { cumulative: string }>) => {
    const bgRatio = maxBidQty > 0 ? parseFloat(item.quantity) / maxBidQty : 0;
    return (
      <View style={styles.row}>
        <View
          style={[
            styles.bgBar,
            {
              width: `${Math.max(bgRatio * 100, 2)}%`,
              backgroundColor: colors.green,
            },
          ]}
        />
        <Text style={[styles.priceText, styles.bidPrice]}>{formatPrice(item.price, 4)}</Text>
        <Text style={styles.qtyText}>{formatQuantity(item.quantity)}</Text>
        <Text style={styles.cumulativeText}>{formatQuantity(item.cumulative)}</Text>
      </View>
    );
  };

  const midPrice = depthData
    ? new Big(depthData.asks[0]?.price || '0')
        .plus(depthData.bids[0]?.price || '0')
        .div(2)
        .toFixed(4)
    : '--';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.headerText, { flex: 1.5 }]}>价格(USDT)</Text>
        <Text style={[styles.headerText, { flex: 1 }]}>数量</Text>
        <Text style={[styles.headerText, { flex: 1 }]}>累计</Text>
      </View>

      {/* Asks */}
      <View style={styles.asksContainer}>
        {askRows.map((item, index) => (
          <View key={`ask-${index}`}>
            {renderAskItem({ item, index, separators: { highlight: () => {}, unhighlight: () => {}, updateProps: () => {} } })}
          </View>
        ))}
      </View>

      {/* Mid Price */}
      <View style={styles.midRow}>
        <Text style={styles.midPriceText}>{midPrice}</Text>
      </View>

      {/* Bids */}
      <View style={styles.bidsContainer}>
        {bidRows.map((item, index) => (
          <View key={`bid-${index}`}>
            {renderBidItem({ item, index, separators: { highlight: () => {}, unhighlight: () => {}, updateProps: () => {} } })}
          </View>
        ))}
      </View>
    </View>
  );
};

function calcCumulative(
  levels: DepthLevel[],
  side: 'asks' | 'bids',
): string[] {
  let cumulative = new Big(0);
  return levels.map((level) => {
    cumulative = cumulative.plus(level.quantity);
    return cumulative.toString();
  });
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgSecondary,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  header: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  headerText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    textAlign: 'right',
  },
  asksContainer: {
    marginBottom: 0,
  },
  bidsContainer: {
    marginTop: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 1,
    height: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  bgBar: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    opacity: 0.1,
    borderRadius: 2,
  },
  priceText: {
    fontSize: 11,
    fontFamily: 'monospace',
    flex: 1.5,
    textAlign: 'right',
  },
  askPrice: {
    color: colors.red,
  },
  bidPrice: {
    color: colors.green,
  },
  qtyText: {
    color: colors.textPrimary,
    fontSize: 11,
    fontFamily: 'monospace',
    flex: 1,
    textAlign: 'right',
    marginLeft: spacing.sm,
  },
  cumulativeText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontFamily: 'monospace',
    flex: 1,
    textAlign: 'right',
    marginLeft: spacing.sm,
  },
  midRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    backgroundColor: colors.bgTertiary,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  midPriceText: {
    color: colors.yellow,
    fontSize: 14,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
});

export default OrderBook;