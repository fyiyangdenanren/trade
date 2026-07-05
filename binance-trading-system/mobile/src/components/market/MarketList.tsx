import React, { useCallback, useMemo } from 'react';
import {
  FlatList,
  TouchableOpacity,
  Text,
  View,
  StyleSheet,
  ListRenderItemInfo,
} from 'react-native';
import { useMarketStore } from '@/stores/marketStore';
import { Ticker24h } from '@/types/market';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { formatPrice, formatPercent } from '@/utils/format';
import PriceText from '@/components/common/PriceText';

interface MarketListProps {
  searchQuery: string;
  onSymbolPress: (symbol: string) => void;
}

interface MarketItem {
  symbol: string;
  ticker: Ticker24h | undefined;
}

const MarketList: React.FC<MarketListProps> = ({ searchQuery, onSymbolPress }) => {
  const { tickerMap, symbols } = useMarketStore();

  const filteredData = useMemo(() => {
    const baseList = symbols.length > 0
      ? symbols
      : Object.keys(tickerMap);

    return baseList
      .filter((symbol) =>
        symbol.toLowerCase().includes(searchQuery.toLowerCase()),
      )
      .map((symbol) => ({
        symbol,
        ticker: tickerMap[symbol],
      }))
      .sort((a, b) => {
        const aVol = parseFloat(a.ticker?.quoteVolume || '0');
        const bVol = parseFloat(b.ticker?.quoteVolume || '0');
        return bVol - aVol;
      });
  }, [symbols, tickerMap, searchQuery]);

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<MarketItem>) => {
      const { symbol, ticker } = item;
      const hasPositiveChange = ticker
        ? parseFloat(ticker.priceChangePercent || '0') >= 0
        : false;

      return (
        <TouchableOpacity
          style={styles.item}
          onPress={() => onSymbolPress(symbol)}
          activeOpacity={0.7}>
          <View style={styles.symbolSection}>
            <Text style={styles.symbolText}>{symbol.replace('USDT', '')}</Text>
            <Text style={styles.symbolQuote}>/USDT</Text>
          </View>
          <View style={styles.priceSection}>
            {ticker ? (
              <>
                <PriceText
                  price={ticker.lastPrice}
                  fontSize={15}
                  decimals={4}
                />
                <Text
                  style={[
                    styles.changeText,
                    { color: hasPositiveChange ? colors.green : colors.red },
                  ]}>
                  {formatPercent(ticker.priceChangePercent)}
                </Text>
              </>
            ) : (
              <Text style={styles.loadingText}>--</Text>
            )}
          </View>
        </TouchableOpacity>
      );
    },
    [onSymbolPress],
  );

  const keyExtractor = useCallback((item: MarketItem) => item.symbol, []);

  return (
    <FlatList
      data={filteredData}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listContent}
      initialNumToRender={20}
      maxToRenderPerBatch={10}
      windowSize={10}
    />
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: spacing.xxl,
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    minHeight: 52,
  },
  symbolSection: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  symbolText: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  symbolQuote: {
    color: colors.textSecondary,
    fontSize: 12,
    marginLeft: 2,
  },
  priceSection: {
    alignItems: 'flex-end',
  },
  changeText: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
});

export default MarketList;