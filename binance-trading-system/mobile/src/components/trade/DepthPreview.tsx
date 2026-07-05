import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import Big from 'big.js';
import { useDepth } from '@/hooks/useDepth';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { formatPrice, formatQuantity } from '@/utils/format';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_WIDTH = SCREEN_WIDTH - spacing.lg * 2;
const CHART_HEIGHT = 140;
const LEVELS = 10;
const BAR_HEIGHT = 10;
const BAR_GAP = 2;

const DepthPreview: React.FC = () => {
  const { depthData } = useDepth();

  const { maxBidQty, maxAskQty, bids, asks } = useMemo(() => {
    if (!depthData) {
      return { maxBidQty: 0, maxAskQty: 0, bids: [], asks: [] };
    }

    const bidSlice = depthData.bids.slice(0, LEVELS);
    const askSlice = depthData.asks.slice(0, LEVELS);

    let maxBid = 0;
    let maxAsk = 0;
    bidSlice.forEach((b) => {
      maxBid = Math.max(maxBid, parseFloat(b.quantity));
    });
    askSlice.forEach((a) => {
      maxAsk = Math.max(maxAsk, parseFloat(a.quantity));
    });

    const globalMax = Math.max(maxBid, maxAsk);

    return {
      maxBidQty: globalMax,
      maxAskQty: globalMax,
      bids: bidSlice.reverse(),
      asks: askSlice,
    };
  }, [depthData]);

  if (!depthData) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>加载深度数据...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>深度预览</Text>

      {/* Asks (Red) - top */}
      <View style={styles.depthSection}>
        {asks.map((level, index) => {
          const widthRatio = maxAskQty > 0
            ? parseFloat(level.quantity) / maxAskQty
            : 0;
          return (
            <View key={`ask-${index}`} style={styles.barRow}>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: Math.max(widthRatio * CHART_WIDTH * 0.45, 1),
                      backgroundColor: colors.red,
                      opacity: 0.3 + 0.7 * (1 - index / LEVELS),
                    },
                  ]}
                />
              </View>
              <Text style={styles.priceTextRed}>
                {formatPrice(level.price, 4)}
              </Text>
              <Text style={styles.qtyText}>
                {formatQuantity(level.quantity)}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Spread */}
      <View style={styles.spreadRow}>
        <Text style={styles.spreadText}>
          价差: {formatPrice(
            new Big(asks[0]?.price || '0')
              .minus(bids[bids.length - 1]?.price || '0')
              .toString(),
            4
          )}
        </Text>
      </View>

      {/* Bids (Green) - bottom */}
      <View style={styles.depthSection}>
        {bids.map((level, index) => {
          const widthRatio = maxBidQty > 0
            ? parseFloat(level.quantity) / maxBidQty
            : 0;
          return (
            <View key={`bid-${index}`} style={styles.barRow}>
              <View style={styles.barContainer}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: Math.max(widthRatio * CHART_WIDTH * 0.45, 1),
                      backgroundColor: colors.green,
                      opacity: 0.3 + 0.7 * (index / LEVELS),
                    },
                  ]}
                />
              </View>
              <Text style={styles.priceTextGreen}>
                {formatPrice(level.price, 4)}
              </Text>
              <Text style={styles.qtyText}>
                {formatQuantity(level.quantity)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgSecondary,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
  },
  depthSection: {
    marginBottom: spacing.xs,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: BAR_HEIGHT + BAR_GAP,
    marginBottom: BAR_GAP,
  },
  barContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: 2,
  },
  priceTextRed: {
    color: colors.red,
    fontSize: 10,
    fontFamily: 'monospace',
    width: 70,
    textAlign: 'right',
    marginLeft: spacing.sm,
  },
  priceTextGreen: {
    color: colors.green,
    fontSize: 10,
    fontFamily: 'monospace',
    width: 70,
    textAlign: 'right',
    marginLeft: spacing.sm,
  },
  qtyText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontFamily: 'monospace',
    width: 55,
    textAlign: 'right',
    marginLeft: spacing.sm,
  },
  spreadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    marginVertical: spacing.xs,
  },
  spreadText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: spacing.lg,
  },
});

export default DepthPreview;