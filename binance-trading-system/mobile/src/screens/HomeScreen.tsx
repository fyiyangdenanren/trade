import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMarketStore } from '@/stores/marketStore';
import { HomeStackParamList } from '@/navigation/types';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import SearchBar from '@/components/market/SearchBar';
import MarketList from '@/components/market/MarketList';

type NavigationProp = NativeStackNavigationProp<HomeStackParamList, 'Home'>;

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { fetchSymbols, fetchAllTickers, isLoadingSymbols } = useMarketStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    fetchSymbols();
    fetchAllTickers();
  }, [fetchSymbols, fetchAllTickers]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([fetchSymbols(), fetchAllTickers()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [fetchSymbols, fetchAllTickers]);

  const handleSymbolPress = useCallback(
    (symbol: string) => {
      // Navigate to Trade tab with symbol param
      navigation.getParent()?.navigate('TradeTab', {
        screen: 'Trade',
        params: { symbol },
      });
    },
    [navigation],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>行情</Text>
      </View>

      <SearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="搜索交易对..."
      />

      {isLoadingSymbols && !isRefreshing ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.yellow} />
          <Text style={styles.loadingText}>加载行情数据...</Text>
        </View>
      ) : (
        <MarketList
          searchQuery={searchQuery}
          onSymbolPress={handleSymbolPress}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: spacing.md,
  },
});

export default HomeScreen;