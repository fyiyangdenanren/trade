<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { createChart, ColorType, CrosshairMode, type IChartApi, type ISeriesApi, type CandlestickData, type HistogramData, type Time } from 'lightweight-charts'
import { useMarketStore } from '@/stores/market'
import { useKline } from '@/composables/useKline'
import { KLINE_INTERVALS } from '@/utils/constants'

const marketStore = useMarketStore()
const { currentInterval, klineData, setInterval, subscribeToKline, unsubscribeFromKline } = useKline()

const chartContainer = ref<HTMLDivElement | null>(null)
let chart: IChartApi | null = null
let candlestickSeries: ISeriesApi<'Candlestick'> | null = null
let volumeSeries: ISeriesApi<'Histogram'> | null = null

const activeInterval = ref('1h')

function initChart() {
  if (!chartContainer.value) return

  chart = createChart(chartContainer.value, {
    layout: {
      background: { type: ColorType.Solid, color: '#0B0E11' },
      textColor: '#848E9C',
    },
    grid: {
      vertLines: { color: '#1E2329' },
      horzLines: { color: '#1E2329' },
    },
    crosshair: {
      mode: CrosshairMode.Normal,
    },
    rightPriceScale: {
      borderColor: '#2B3139',
      scaleMargins: {
        top: 0.1,
        bottom: 0.3,
      },
    },
    timeScale: {
      borderColor: '#2B3139',
      timeVisible: true,
      secondsVisible: false,
    },
    width: chartContainer.value.clientWidth,
    height: chartContainer.value.clientHeight,
  })

  candlestickSeries = chart.addCandlestickSeries({
    upColor: '#0ECB81',
    downColor: '#F6465D',
    borderUpColor: '#0ECB81',
    borderDownColor: '#F6465D',
    wickUpColor: '#0ECB81',
    wickDownColor: '#F6465D',
  })

  volumeSeries = chart.addHistogramSeries({
    color: '#26a69a',
    priceFormat: {
      type: 'volume',
    },
    priceScaleId: '',
  })

  volumeSeries.priceScale().applyOptions({
    scaleMargins: {
      top: 0.8,
      bottom: 0,
    },
  })

  chart.timeScale().fitContent()
}

function updateChartData() {
  if (!candlestickSeries || !volumeSeries) return

  const candleData: CandlestickData[] = []
  const volumeData: HistogramData[] = []

  klineData.value.forEach((kline) => {
    const time = (kline.openTime / 1000) as Time

    candleData.push({
      time,
      open: parseFloat(kline.open),
      high: parseFloat(kline.high),
      low: parseFloat(kline.low),
      close: parseFloat(kline.close),
    })

    volumeData.push({
      time,
      value: parseFloat(kline.volume),
      color: parseFloat(kline.close) >= parseFloat(kline.open)
        ? 'rgba(14, 203, 129, 0.3)'
        : 'rgba(246, 70, 93, 0.3)',
    })
  })

  candlestickSeries.setData(candleData)
  volumeSeries.setData(volumeData)
}

function handleResize() {
  if (chart && chartContainer.value) {
    chart.applyOptions({
      width: chartContainer.value.clientWidth,
      height: chartContainer.value.clientHeight,
    })
  }
}

function handleIntervalChange(interval: string) {
  activeInterval.value = interval
  setInterval(interval)
}

watch(
  () => klineData.value,
  () => {
    updateChartData()
  },
  { deep: true }
)

watch(
  () => marketStore.currentSymbol,
  async () => {
    await nextTick()
    updateChartData()
  }
)

onMounted(async () => {
  await nextTick()
  initChart()
  subscribeToKline()
  await setInterval(activeInterval.value)
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  unsubscribeFromKline()
  window.removeEventListener('resize', handleResize)
  if (chart) {
    chart.remove()
    chart = null
  }
})
</script>

<template>
  <div class="kline-chart">
    <div class="chart-toolbar">
      <div class="interval-selector">
        <button
          v-for="interval in KLINE_INTERVALS"
          :key="interval.value"
          class="interval-btn"
          :class="{ active: activeInterval === interval.value }"
          @click="handleIntervalChange(interval.value)"
        >
          {{ interval.label }}
        </button>
      </div>
    </div>
    <div ref="chartContainer" class="chart-container" />
  </div>
</template>

<style scoped>
.kline-chart {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}

.chart-toolbar {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding: var(--spacing-xs) var(--spacing-sm);
  background-color: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.interval-selector {
  display: flex;
  gap: 2px;
}

.interval-btn {
  padding: 2px 8px;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  border-radius: var(--radius-sm);
  transition: all var(--transition-fast);
  background-color: transparent;
  border: none;
  cursor: pointer;
}

.interval-btn:hover {
  color: var(--color-text-primary);
  background-color: var(--color-bg-hover);
}

.interval-btn.active {
  color: var(--color-yellow);
  background-color: var(--color-yellow-bg);
}

.chart-container {
  flex: 1;
  min-height: 0;
}
</style>