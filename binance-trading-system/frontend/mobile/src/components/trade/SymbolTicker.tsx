import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useMarketStore } from '@/stores/marketStore';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { formatPrice, formatPercent, formatVolume } from '@/utils/format';
import PriceText from '@/components/common/PriceText';

const SymbolTicker: React.FC = () => {
  const { currentSymbol, tickerMap } = useMarketStore();
  const ticker = tickerMap[currentSymbol];

  const baseAsset = currentSymbol.replace('USDT', '');
  const changePercent = parseFloat(ticker?.priceChangePercent || '0');
  const isPositive = changePercent >= 0;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.symbolBase}>{baseAsset}</Text>
        <Text style={styles.symbolQuote}>/USDT</Text>
      </View>

      <View style={styles.priceRow}>
        {ticker ? (
          <PriceText
            price={ticker.lastPrice}
            fontSize={28}
            decimals={4}
          />
        ) : (
          <Text style={styles.pricePlaceholder}>--</Text>
        )}
        <View
          style={[
            styles.changeBadge,
            { backgroundColor: isPositive ? colors.green : colors.red },
          ]}>
          <Text style={styles.changeBadgeText}>
            {formatPercent(ticker?.priceChangePercent || '0')}
          </Text>
        </View>
      </View>

      {ticker && (
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>24h 高</Text>
            <Text style={styles.statValue}>{formatPrice(ticker.highPrice, 4)}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>24h 低</Text>
            <Text style={styles.statValue}>{formatPrice(ticker.lowPrice, 4)}</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>24h 量</Text>
            <Text style={styles.statValue}>{formatVolume(ticker.volume)}</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgSecondary,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: spacing.xs,
  },
  symbolBase: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  symbolQuote: {
    color: colors.textSecondary,
    fontSize: 13,
    marginLeft: 2,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  pricePlaceholder: {
    color: colors.textSecondary,
    fontSize: 28,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  changeBadge: {
    marginLeft: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: 4,
  },
  changeBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 11,
    marginBottom: 2,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'monospace',
  },
});

export default SymbolTicker;