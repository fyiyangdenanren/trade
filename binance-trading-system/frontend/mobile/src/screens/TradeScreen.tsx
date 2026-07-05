import React, { useEffect, useCallback, useState, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMarketStore } from '@/stores/marketStore';
import { TradeStackParamList } from '@/navigation/types';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { DEFAULT_SYMBOL } from '@/utils/constants';
import SymbolTicker from '@/components/trade/SymbolTicker';
import KlineChart from '@/components/trade/KlineChart';
import OrderPanel from '@/components/trade/OrderPanel';
import DepthPreview from '@/components/trade/DepthPreview';
import OrderBook from '@/components/trade/OrderBook';

type TradeRouteProp = RouteProp<TradeStackParamList, 'Trade'>;
type TradeNavProp = NativeStackNavigationProp<TradeStackParamList, 'Trade'>;

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

type BottomView = 'depth' | 'orderbook';

const TradeScreen: React.FC = () => {
  const route = useRoute<TradeRouteProp>();
  const navigation = useNavigation<TradeNavProp>();
  const {
    setSymbol,
    currentSymbol,
    fetchAllTickers,
    fetchKlines,
    fetchDepth,
    fetchRecentTrades,
    isLoadingKlines,
  } = useMarketStore();

  const [bottomView, setBottomView] = useState<BottomView>('depth');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Set symbol from navigation params
  useEffect(() => {
    const symbol = route.params?.symbol || DEFAULT_SYMBOL;
    setSymbol(symbol);
  }, [route.params?.symbol, setSymbol]);

  // Fetch initial data
  useEffect(() => {
    fetchAllTickers();
    fetchKlines();
    fetchDepth();
    fetchRecentTrades();
  }, [currentSymbol]);

  // Refresh timer for ticker
  useEffect(() => {
    const timer = setInterval(() => {
      fetchAllTickers();
    }, 5000);
    return () => clearInterval(timer);
  }, [fetchAllTickers]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        fetchAllTickers(),
        fetchKlines(),
        fetchDepth(),
        fetchRecentTrades(),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchAllTickers, fetchKlines, fetchDepth, fetchRecentTrades]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{currentSymbol}</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.yellow}
            colors={[colors.yellow]}
            progressBackgroundColor={colors.bgSecondary}
          />
        }>
        {/* Symbol Ticker */}
        <SymbolTicker />

        {/* K-line Chart */}
        <KlineChart />

        {/* Order Panel */}
        <OrderPanel />

        {/* Bottom View Toggle */}
        <View style={styles.bottomToggle}>
          <TouchableOpacity
            style={[
              styles.bottomToggleButton,
              bottomView === 'depth' && styles.bottomToggleActive,
            ]}
            onPress={() => setBottomView('depth')}>
            <Text
              style={[
                styles.bottomToggleText,
                bottomView === 'depth' && styles.bottomToggleTextActive,
              ]}>
              深度图
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.bottomToggleButton,
              bottomView === 'orderbook' && styles.bottomToggleActive,
            ]}
            onPress={() => setBottomView('orderbook')}>
            <Text
              style={[
                styles.bottomToggleText,
                bottomView === 'orderbook' && styles.bottomToggleTextActive,
              ]}>
              订单簿
            </Text>
          </TouchableOpacity>
        </View>

        {/* Depth Preview or OrderBook */}
        {bottomView === 'depth' ? <DepthPreview /> : <OrderBook />}

        {/* Bottom padding for scroll */}
        <View style={styles.bottomPadding} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.bgSecondary,
  },
  backButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '300',
    lineHeight: 30,
  },
  headerTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  headerRight: {
    width: 36,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  bottomToggle: {
    flexDirection: 'row',
    backgroundColor: colors.bgSecondary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  bottomToggleButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  bottomToggleActive: {
    borderBottomColor: colors.yellow,
  },
  bottomToggleText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  bottomToggleTextActive: {
    color: colors.yellow,
  },
  bottomPadding: {
    height: spacing.xxl,
  },
});

export default TradeScreen;