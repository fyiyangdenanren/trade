import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import Big from 'big.js';
import { useMarketStore } from '@/stores/marketStore';
import { useAuthStore } from '@/stores/authStore';
import { OrderSide, OrderType } from '@/types/order';
import { placeOrder } from '@/api/order';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { formatPrice } from '@/utils/format';

const QUICK_PERCENTAGES = [25, 50, 75, 100];

const OrderPanel: React.FC = () => {
  const { currentSymbol, tickerMap } = useMarketStore();
  const { token } = useAuthStore();

  const [side, setSide] = useState<OrderSide>('BUY');
  const [orderType, setOrderType] = useState<OrderType>('LIMIT');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const ticker = tickerMap[currentSymbol];
  const latestPrice = ticker?.lastPrice || '0';

  // Set price to latest when market order is selected
  const handleOrderTypeChange = useCallback(
    (type: OrderType) => {
      setOrderType(type);
      if (type === 'MARKET') {
        setPrice(latestPrice);
      }
    },
    [latestPrice],
  );

  // Set price to latest when tapping on price area
  const handlePriceTap = useCallback(() => {
    if (orderType === 'LIMIT' && latestPrice !== '0') {
      setPrice(latestPrice);
    }
  }, [orderType, latestPrice]);

  const handleQuickPercentage = useCallback(
    (pct: number) => {
      // Calculate quantity based on percentage of available balance
      // For demo, just set a placeholder
      const baseQty = new Big(0.01);
      const qty = baseQty.times(pct / 100);
      setQuantity(qty.toFixed(4));
    },
    [],
  );

  const estimatedTotal = useMemo(() => {
    try {
      const p = new Big(price || '0');
      const q = new Big(quantity || '0');
      return p.times(q).toFixed(4);
    } catch {
      return '0.00';
    }
  }, [price, quantity]);

  const handleSubmit = useCallback(async () => {
    if (!token) {
      Alert.alert('提示', '请先登录');
      return;
    }

    if (!quantity || parseFloat(quantity) <= 0) {
      Alert.alert('提示', '请输入有效数量');
      return;
    }

    if (orderType === 'LIMIT' && (!price || parseFloat(price) <= 0)) {
      Alert.alert('提示', '请输入有效价格');
      return;
    }

    setIsSubmitting(true);
    try {
      await placeOrder({
        symbol: currentSymbol,
        side,
        type: orderType,
        quantity,
        price: orderType === 'LIMIT' ? price : undefined,
        timeInForce: 'GTC',
      });
      Alert.alert('成功', `${side === 'BUY' ? '买入' : '卖出'}订单已提交`);
      setQuantity('');
      if (orderType === 'LIMIT') {
        setPrice('');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '下单失败';
      Alert.alert('错误', message);
    } finally {
      setIsSubmitting(false);
    }
  }, [token, currentSymbol, side, orderType, price, quantity]);

  const isBuy = side === 'BUY';
  const buttonColor = isBuy ? colors.green : colors.red;
  const buttonLabel = isBuy ? '买入' : '卖出';

  return (
    <View style={styles.container}>
      {/* Buy/Sell Toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            isBuy && styles.toggleButtonActiveBuy,
          ]}
          onPress={() => setSide('BUY')}>
          <Text
            style={[
              styles.toggleText,
              isBuy && styles.toggleTextActive,
            ]}>
            买入
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            !isBuy && styles.toggleButtonActiveSell,
          ]}
          onPress={() => setSide('SELL')}>
          <Text
            style={[
              styles.toggleText,
              !isBuy && styles.toggleTextActive,
            ]}>
            卖出
          </Text>
        </TouchableOpacity>
      </View>

      {/* Limit/Market Toggle */}
      <View style={styles.typeToggleRow}>
        <TouchableOpacity
          style={[
            styles.typeButton,
            orderType === 'LIMIT' && styles.typeButtonActive,
          ]}
          onPress={() => handleOrderTypeChange('LIMIT')}>
          <Text
            style={[
              styles.typeText,
              orderType === 'LIMIT' && styles.typeTextActive,
            ]}>
            限价
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.typeButton,
            orderType === 'MARKET' && styles.typeButtonActive,
          ]}
          onPress={() => handleOrderTypeChange('MARKET')}>
          <Text
            style={[
              styles.typeText,
              orderType === 'MARKET' && styles.typeTextActive,
            ]}>
            市价
          </Text>
        </TouchableOpacity>
      </View>

      {/* Price Input */}
      {orderType === 'LIMIT' && (
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>价格 (USDT)</Text>
          <TouchableOpacity onPress={handlePriceTap}>
            <TextInput
              style={styles.input}
              value={price}
              onChangeText={setPrice}
              placeholder="0.00"
              placeholderTextColor={colors.textSecondary}
              keyboardType="decimal-pad"
              editable={true}
            />
          </TouchableOpacity>
          {latestPrice !== '0' && (
            <Text style={styles.hintText}>
              最新价: {formatPrice(latestPrice, 4)}
            </Text>
          )}
        </View>
      )}

      {/* Quantity Input */}
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>
          数量 ({currentSymbol.replace('USDT', '')})
        </Text>
        <TextInput
          style={styles.input}
          value={quantity}
          onChangeText={setQuantity}
          placeholder="0.00"
          placeholderTextColor={colors.textSecondary}
          keyboardType="decimal-pad"
        />
      </View>

      {/* Quick Percentage Buttons */}
      <View style={styles.quickRow}>
        {QUICK_PERCENTAGES.map((pct) => (
          <TouchableOpacity
            key={pct}
            style={styles.quickButton}
            onPress={() => handleQuickPercentage(pct)}>
            <Text style={styles.quickButtonText}>{pct}%</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Estimated Total */}
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>预估总额</Text>
        <Text style={styles.totalValue}>
          {estimatedTotal} USDT
        </Text>
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        style={[styles.submitButton, { backgroundColor: buttonColor }]}
        onPress={handleSubmit}
        disabled={isSubmitting}
        activeOpacity={0.8}>
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={styles.submitButtonText}>
            {buttonLabel} {currentSymbol.replace('USDT', '')}
          </Text>
        )}
      </TouchableOpacity>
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
  toggleRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  toggleButtonActiveBuy: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  toggleButtonActiveSell: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  toggleText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '700',
  },
  toggleTextActive: {
    color: '#FFFFFF',
  },
  typeToggleRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  typeButton: {
    flex: 1,
    paddingVertical: spacing.xs,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  typeButtonActive: {
    borderBottomColor: colors.yellow,
  },
  typeText: {
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  typeTextActive: {
    color: colors.yellow,
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.bgTertiary,
    borderRadius: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    color: colors.textPrimary,
    fontSize: 16,
    fontFamily: 'monospace',
    borderWidth: 1,
    borderColor: colors.border,
  },
  hintText: {
    color: colors.textSecondary,
    fontSize: 11,
    marginTop: spacing.xs,
  },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  quickButton: {
    flex: 1,
    marginHorizontal: 2,
    paddingVertical: spacing.xs,
    backgroundColor: colors.bgTertiary,
    borderRadius: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  quickButtonText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    marginBottom: spacing.md,
  },
  totalLabel: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  totalValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  submitButton: {
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default OrderPanel;