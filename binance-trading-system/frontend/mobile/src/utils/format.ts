import Big from 'big.js';
import dayjs from 'dayjs';

/**
 * Format a price string with appropriate decimal places
 */
export function formatPrice(price: string, decimals: number = 2): string {
  try {
    const num = new Big(price);
    if (num.eq(0)) return '0.00';
    if (num.lt(0.01)) return num.toFixed(6);
    if (num.lt(1)) return num.toFixed(4);
    if (num.lt(1000)) return num.toFixed(decimals);
    return num.toFixed(decimals);
  } catch {
    return price;
  }
}

/**
 * Format a quantity string with appropriate decimal places
 */
export function formatQuantity(qty: string, decimals: number = 4): string {
  try {
    const num = new Big(qty);
    if (num.eq(0)) return '0';
    return num.toFixed(decimals);
  } catch {
    return qty;
  }
}

/**
 * Format a percentage string with sign
 */
export function formatPercent(percent: string, decimals: number = 2): string {
  try {
    const num = new Big(percent);
    const sign = num.gte(0) ? '+' : '';
    return `${sign}${num.toFixed(decimals)}%`;
  } catch {
    return `${percent}%`;
  }
}

/**
 * Format a timestamp to human-readable time
 */
export function formatTime(
  timestamp: number,
  format: string = 'YYYY-MM-DD HH:mm:ss',
): string {
  if (timestamp <= 0) return '--';
  return dayjs(timestamp).format(format);
}

/**
 * Format a timestamp to relative time (e.g., "2h ago")
 */
export function formatRelativeTime(timestamp: number): string {
  const now = dayjs();
  const target = dayjs(timestamp);
  const diffMinutes = now.diff(target, 'minute');

  if (diffMinutes < 1) return '刚刚';
  if (diffMinutes < 60) return `${diffMinutes}分钟前`;
  const diffHours = now.diff(target, 'hour');
  if (diffHours < 24) return `${diffHours}小时前`;
  const diffDays = now.diff(target, 'day');
  if (diffDays < 30) return `${diffDays}天前`;
  return formatTime(timestamp, 'MM-DD HH:mm');
}

/**
 * Format a large number with abbreviation (K, M, B)
 */
export function formatVolume(volume: string): string {
  try {
    const num = new Big(volume);
    if (num.gte(1_000_000_000)) {
      return `${num.div(1_000_000_000).toFixed(2)}B`;
    }
    if (num.gte(1_000_000)) {
      return `${num.div(1_000_000).toFixed(2)}M`;
    }
    if (num.gte(1_000)) {
      return `${num.div(1_000).toFixed(2)}K`;
    }
    return num.toFixed(2);
  } catch {
    return volume;
  }
}

/**
 * Format currency amount (e.g., USDT)
 */
export function formatCurrency(amount: string, decimals: number = 2): string {
  try {
    const num = new Big(amount);
    return num.toFixed(decimals);
  } catch {
    return amount;
  }
}