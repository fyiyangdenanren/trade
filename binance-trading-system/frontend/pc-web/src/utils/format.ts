import Big from 'big.js'
import dayjs from 'dayjs'

/**
 * Format a price string to a fixed number of decimal places
 */
export function formatPrice(price: string | number, decimals = 2): string {
  try {
    const num = new Big(price)
    if (num.eq(0)) return '0.00'
    return num.toFixed(decimals)
  } catch {
    return String(price)
  }
}

/**
 * Format a quantity string to appropriate decimal places
 */
export function formatQuantity(quantity: string | number, decimals = 4): string {
  try {
    const num = new Big(quantity)
    if (num.eq(0)) return '0'
    return num.toFixed(decimals)
  } catch {
    return String(quantity)
  }
}

/**
 * Format a percentage value with sign
 */
export function formatPercent(percent: string | number, decimals = 2): string {
  try {
    const num = new Big(percent)
    const sign = num.gte(0) ? '+' : ''
    return `${sign}${num.toFixed(decimals)}%`
  } catch {
    return `${percent}%`
  }
}

/**
 * Format a timestamp to readable time string
 */
export function formatTime(timestamp: number, format = 'HH:mm:ss'): string {
  return dayjs(timestamp).format(format)
}

/**
 * Format a timestamp to readable date string
 */
export function formatDate(timestamp: number, format = 'YYYY-MM-DD HH:mm:ss'): string {
  return dayjs(timestamp).format(format)
}

/**
 * Format a number with thousands separators
 */
export function formatNumber(num: string | number, decimals = 2): string {
  try {
    const n = new Big(num)
    const parts = n.toFixed(decimals).split('.')
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    return parts.join('.')
  } catch {
    return String(num)
  }
}

/**
 * Format a USDT value for display
 */
export function formatUSDT(value: string | number, decimals = 2): string {
  return `$${formatNumber(value, decimals)}`
}

/**
 * Format volume for display (shorthand for large numbers)
 */
export function formatVolume(volume: string | number): string {
  try {
    const n = new Big(volume)
    if (n.gte(1e9)) return `${n.div(1e9).toFixed(2)}B`
    if (n.gte(1e6)) return `${n.div(1e6).toFixed(2)}M`
    if (n.gte(1e3)) return `${n.div(1e3).toFixed(2)}K`
    return n.toFixed(2)
  } catch {
    return String(volume)
  }
}

/**
 * Get color class based on price change direction
 */
export function getPriceColor(change: string | number): string {
  try {
    const n = new Big(change)
    if (n.gt(0)) return 'var(--color-green)'
    if (n.lt(0)) return 'var(--color-red)'
    return 'var(--color-text-secondary)'
  } catch {
    return 'var(--color-text-secondary)'
  }
}

/**
 * Truncate an address for display
 */
export function truncateAddress(address: string, startLen = 6, endLen = 4): string {
  if (!address || address.length <= startLen + endLen) return address
  return `${address.slice(0, startLen)}...${address.slice(-endLen)}`
}