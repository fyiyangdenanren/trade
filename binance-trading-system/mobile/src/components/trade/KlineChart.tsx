import React, { useMemo, useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { VictoryChart, VictoryCandlestick, VictoryBar, VictoryAxis, VictoryTheme, VictoryLine } from 'victory-native';
import { useKline } from '@/hooks/useKline';
import { KlineData, KlineInterval } from '@/types/market';
import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { KLINE_INTERVALS } from '@/utils/constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CHART_HEIGHT = 280;
const VOLUME_HEIGHT = 60;

const KlineChart: React.FC = () => {
  const { klineData, interval, setInterval, isLoading } = useKline();

  const candleData = useMemo(() => {
    return klineData.map((k: KlineData) => ({
      x: new Date(k.openTime),
      open: parseFloat(k.open),
      high: parseFloat(k.high),
      low: parseFloat(k.low),
      close: parseFloat(k.close),
    }));
  }, [klineData]);

  const volumeData = useMemo(() => {
    return klineData.map((k: KlineData) => {
      const isUp = parseFloat(k.close) >= parseFloat(k.open);
      return {
        x: new Date(k.openTime),
        y: parseFloat(k.volume),
        fill: isUp ? colors.green : colors.red,
      };
    });
  }, [klineData]);

  const [touchIndex, setTouchIndex] = useState<number | null>(null);

  const handleIntervalPress = useCallback(
    (key: KlineInterval) => {
      setInterval(key);
    },
    [setInterval],
  );

  return (
    <View style={styles.container}>
      {/* Interval Selector */}
      <View style={styles.intervalRow}>
        {KLINE_INTERVALS.map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.intervalButton,
              interval === item.key && styles.intervalButtonActive,
            ]}
            onPress={() => handleIntervalPress(item.key)}>
            <Text
              style={[
                styles.intervalText,
                interval === item.key && styles.intervalTextActive,
              ]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* K-line Chart */}
      <View style={styles.chartContainer}>
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>加载中...</Text>
          </View>
        ) : candleData.length > 0 ? (
          <VictoryChart
            width={SCREEN_WIDTH - spacing.lg * 2}
            height={CHART_HEIGHT}
            padding={{ top: 10, bottom: 30, left: 0, right: 0 }}
            theme={VictoryTheme.material}
            domainPadding={{ x: 5 }}>
            <VictoryAxis
              style={{
                axis: { stroke: colors.border },
                tickLabels: { fill: colors.textSecondary, fontSize: 10 },
                grid: { stroke: colors.border, strokeDasharray: '4,4' },
              }}
            />
            <VictoryAxis
              dependentAxis
              style={{
                axis: { stroke: colors.border },
                tickLabels: { fill: colors.textSecondary, fontSize: 10 },
                grid: { stroke: colors.border, strokeDasharray: '4,4' },
              }}
              tickFormat={(t: number) => {
                if (t >= 1000) return `${(t / 1000).toFixed(1)}k`;
                return t.toFixed(1);
              }}
            />
            <VictoryCandlestick
              data={candleData}
              candleColors={{
                positive: colors.green,
                negative: colors.red,
              }}
              candleRatio={0.8}
              style={{
                data: {
                  stroke: 'transparent',
                },
              }}
            />
          </VictoryChart>
        ) : (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>暂无数据</Text>
          </View>
        )}
      </View>

      {/* Volume Chart */}
      <View style={styles.volumeContainer}>
        {volumeData.length > 0 && (
          <VictoryChart
            width={SCREEN_WIDTH - spacing.lg * 2}
            height={VOLUME_HEIGHT}
            padding={{ top: 0, bottom: 20, left: 0, right: 0 }}
            domainPadding={{ x: 5 }}>
            <VictoryBar
              data={volumeData}
              style={{
                data: {
                  fill: ({ datum }: { datum: { fill: string } }) => datum.fill,
                  width: 3,
                },
              }}
            />
          </VictoryChart>
        )}
      </View>

      {/* Touch indicator */}
      {touchIndex !== null && klineData[touchIndex] && (
        <View style={styles.crosshairInfo}>
          <Text style={styles.crosshairText}>
            O: {klineData[touchIndex].open} H: {klineData[touchIndex].high}
          </Text>
          <Text style={styles.crosshairText}>
            L: {klineData[touchIndex].low} C: {klineData[touchIndex].close}
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.bgSecondary,
    paddingVertical: spacing.sm,
  },
  intervalRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.sm,
    flexWrap: 'wrap',
  },
  intervalButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 4,
    marginRight: spacing.xs,
    marginBottom: spacing.xs,
    backgroundColor: colors.bgTertiary,
  },
  intervalButtonActive: {
    backgroundColor: colors.yellow,
  },
  intervalText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  intervalTextActive: {
    color: colors.bgPrimary,
  },
  chartContainer: {
    height: CHART_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  volumeContainer: {
    height: VOLUME_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  crosshairInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
    backgroundColor: colors.bgTertiary,
  },
  crosshairText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontFamily: 'monospace',
  },
});

export default KlineChart;