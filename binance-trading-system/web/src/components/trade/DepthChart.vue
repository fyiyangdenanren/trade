<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useDepth } from '@/composables/useDepth'
import Big from 'big.js'

const { depthData, subscribeToDepth, unsubscribeFromDepth } = useDepth()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const containerRef = ref<HTMLDivElement | null>(null)

let animationFrameId: number | null = null

function draw() {
  const canvas = canvasRef.value
  const container = containerRef.value
  if (!canvas || !container || !depthData.value) return

  const dpr = window.devicePixelRatio || 1
  const rect = container.getBoundingClientRect()
  canvas.width = rect.width * dpr
  canvas.height = rect.height * dpr
  canvas.style.width = rect.width + 'px'
  canvas.style.height = rect.height + 'px'

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.scale(dpr, dpr)

  const w = rect.width
  const h = rect.height
  const padding = { top: 10, right: 10, bottom: 30, left: 10 }
  const chartW = w - padding.left - padding.right
  const chartH = h - padding.top - padding.bottom

  const bids = depthData.value.bids
  const asks = depthData.value.asks

  // Calculate cumulative volumes
  const bidCumulative: { price: Big; cumQty: Big }[] = []
  let bidTotal = new Big(0)
  bids.forEach((b) => {
    bidTotal = bidTotal.plus(b.quantity)
    bidCumulative.push({ price: new Big(b.price), cumQty: bidTotal })
  })

  const askCumulative: { price: Big; cumQty: Big }[] = []
  let askTotal = new Big(0)
  asks.forEach((a) => {
    askTotal = askTotal.plus(a.quantity)
    askCumulative.push({ price: new Big(a.price), cumQty: askTotal })
  })

  // Find price range
  const allPrices = [
    ...bidCumulative.map((b) => b.price),
    ...askCumulative.map((a) => a.price),
  ]
  if (allPrices.length === 0) return

  const minPrice = allPrices.reduce((min, p) => (p.lt(min) ? p : min))
  const maxPrice = allPrices.reduce((max, p) => (p.gt(max) ? p : max))
  const priceRange = maxPrice.minus(minPrice)
  if (priceRange.eq(0)) return

  const maxCumQty = bidTotal.gt(askTotal) ? bidTotal : askTotal
  if (maxCumQty.eq(0)) return

  function priceToX(price: Big): number {
    return padding.left + price.minus(minPrice).div(priceRange).toNumber() * chartW
  }

  function qtyToY(qty: Big): number {
    return padding.top + chartH - qty.div(maxCumQty).toNumber() * chartH
  }

  // Clear
  ctx.clearRect(0, 0, w, h)

  // Draw background grid
  ctx.strokeStyle = '#1E2329'
  ctx.lineWidth = 0.5
  const gridLines = 6
  for (let i = 0; i <= gridLines; i++) {
    const y = padding.top + (chartH / gridLines) * i
    ctx.beginPath()
    ctx.moveTo(padding.left, y)
    ctx.lineTo(padding.left + chartW, y)
    ctx.stroke()
  }

  // Draw bid area (green)
  if (bidCumulative.length > 1) {
    ctx.beginPath()
    const firstBid = bidCumulative[0]
    ctx.moveTo(priceToX(firstBid.price), qtyToY(new Big(0)))

    bidCumulative.forEach((b) => {
      ctx.lineTo(priceToX(b.price), qtyToY(b.cumQty))
    })

    ctx.lineTo(priceToX(bidCumulative[bidCumulative.length - 1].price), qtyToY(new Big(0)))
    ctx.closePath()
    ctx.fillStyle = 'rgba(14, 203, 129, 0.15)'
    ctx.fill()

    // Draw bid line
    ctx.beginPath()
    bidCumulative.forEach((b, i) => {
      const x = priceToX(b.price)
      const y = qtyToY(b.cumQty)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.strokeStyle = '#0ECB81'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // Draw ask area (red)
  if (askCumulative.length > 1) {
    ctx.beginPath()
    const firstAsk = askCumulative[0]
    ctx.moveTo(priceToX(firstAsk.price), qtyToY(new Big(0)))

    askCumulative.forEach((a) => {
      ctx.lineTo(priceToX(a.price), qtyToY(a.cumQty))
    })

    ctx.lineTo(priceToX(askCumulative[askCumulative.length - 1].price), qtyToY(new Big(0)))
    ctx.closePath()
    ctx.fillStyle = 'rgba(246, 70, 93, 0.15)'
    ctx.fill()

    // Draw ask line
    ctx.beginPath()
    askCumulative.forEach((a, i) => {
      const x = priceToX(a.price)
      const y = qtyToY(a.cumQty)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.strokeStyle = '#F6465D'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }

  // Draw price labels
  ctx.fillStyle = '#848E9C'
  ctx.font = '10px sans-serif'
  const priceLabels = 5
  for (let i = 0; i <= priceLabels; i++) {
    const price = minPrice.plus(priceRange.times(i / priceLabels))
    const x = priceToX(price)
    const label = price.toFixed(2)
    const textWidth = ctx.measureText(label).width
    ctx.fillText(label, x - textWidth / 2, h - 5)
  }
}

watch(
  () => depthData.value,
  () => {
    if (animationFrameId) cancelAnimationFrame(animationFrameId)
    animationFrameId = requestAnimationFrame(draw)
  },
  { deep: true }
)

onMounted(async () => {
  await nextTick()
  subscribeToDepth()
  draw()
})

onUnmounted(() => {
  unsubscribeFromDepth()
  if (animationFrameId) cancelAnimationFrame(animationFrameId)
})
</script>

<template>
  <div class="depth-chart">
    <div class="depth-header">
      <span class="depth-title">深度图</span>
    </div>
    <div ref="containerRef" class="depth-canvas-container">
      <canvas ref="canvasRef" />
    </div>
  </div>
</template>

<style scoped>
.depth-chart {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
}

.depth-header {
  padding: var(--spacing-xs) var(--spacing-sm);
  background-color: var(--color-bg-secondary);
  border-bottom: 1px solid var(--color-border);
  flex-shrink: 0;
}

.depth-title {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  text-transform: uppercase;
}

.depth-canvas-container {
  flex: 1;
  min-height: 0;
  position: relative;
}

.depth-canvas-container canvas {
  position: absolute;
  top: 0;
  left: 0;
}
</style>