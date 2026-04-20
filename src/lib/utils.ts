import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ASSET_CONFIG, type SupportedAsset } from '@/types'

/**
 * Merge Tailwind classes safely (clsx + tailwind-merge)
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format an amount as Nigerian Naira: ₦1,234.56
 */
export function formatNGN(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format a USD amount: $1,234.56
 */
export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format an amount in the user's preferred display currency.
 * Pair with `useCurrency()` to get the currency code.
 */
export function formatCurrency(amount: number, currency: 'USD' | 'NGN'): string {
  return currency === 'NGN' ? formatNGN(amount) : formatUSD(amount)
}

/**
 * Format a crypto amount with the appropriate decimal places.
 * e.g. formatCrypto(0.00012345, 'BTC') → "0.00012345 BTC"
 */
export function formatCrypto(amount: number, asset: SupportedAsset): string {
  const config = ASSET_CONFIG[asset]
  const decimals = config?.decimals ?? 8
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: decimals,
  })
  return `${formatted} ${asset}`
}

/**
 * Format a relative timestamp: "2 min ago", "3 hrs ago", "Yesterday"
 */
export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHrs = Math.floor(diffMin / 60)
  const diffDays = Math.floor(diffHrs / 24)

  if (diffSec < 60) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHrs < 24) return `${diffHrs}h ago`
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`

  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })
}

/**
 * Truncate a wallet address: "0x1234...abcd"
 */
export function truncateAddress(address: string, chars = 6): string {
  if (!address || address.length <= chars * 2 + 3) return address
  return `${address.slice(0, chars)}...${address.slice(-chars)}`
}

/**
 * Parse a NUMERIC string from Postgres to a JS number safely
 */
export function parseNumeric(value: string | null | undefined): number {
  if (!value) return 0
  const n = parseFloat(value)
  return isNaN(n) ? 0 : n
}
