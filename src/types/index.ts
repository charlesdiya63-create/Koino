// ----------------------------------------------------------------
// Database entity types — mirror the Supabase schema
// ----------------------------------------------------------------

export type UserRole = 'user' | 'admin'
export type KYCStatus = 'pending' | 'submitted' | 'approved' | 'rejected'
export type TransactionStatus = 'pending' | 'completed' | 'failed' | 'cancelled'
export type TransactionType =
  | 'buy'
  | 'sell'
  | 'swap'
  | 'send'
  | 'receive'
  | 'deposit'
  | 'withdrawal'
  | 'interest'
  | 'bill_payment'
  | 'card_debit'

export type SupportedAsset = 'BTC' | 'ETH' | 'USDT' | 'BNB' | 'DOGE' | 'NGN'

export interface Profile {
  id: string
  username: string | null
  display_name: string | null
  phone: string | null
  avatar_url: string | null
  role: UserRole
  kyc_status: KYCStatus
  kyc_rejection_reason: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Wallet {
  id: string
  user_id: string
  asset: SupportedAsset
  balance: string // NUMERIC returned as string from Postgres
  locked_balance: string
  deposit_address: string | null
  interest_enabled: boolean
  created_at: string
  updated_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: TransactionType
  status: TransactionStatus
  from_asset: SupportedAsset | null
  from_amount: string | null
  to_asset: SupportedAsset | null
  to_amount: string | null
  fee_asset: SupportedAsset | null
  fee_amount: string
  exchange_rate: string | null
  reference_id: string | null
  counterparty_user_id: string | null
  metadata: Record<string, unknown> | null
  created_at: string
  completed_at: string | null
}

export interface KYCSubmission {
  id: string
  user_id: string
  id_document_url: string
  selfie_url: string
  id_type: 'national_id' | 'passport' | 'drivers_license' | null
  id_number: string | null
  full_name: string | null
  date_of_birth: string | null
  status: KYCStatus
  reviewed_by: string | null
  reviewed_at: string | null
  rejection_reason: string | null
  submitted_at: string
}

export interface ExchangeRate {
  id: string
  base_asset: string
  quote_asset: string
  rate: string
  source: string | null
  fetched_at: string
}

export interface PlatformSetting {
  key: string
  value: string
  description: string | null
  updated_by: string | null
  updated_at: string
}

export interface PlatformDepositAddress {
  asset: SupportedAsset
  address: string | null
  network: string | null
  memo: string | null
  network_fee: string           // NUMERIC — fee charged on withdrawal
  min_withdrawal: string        // NUMERIC — minimum withdrawal amount
  fee_asset: string | null      // Native gas token for this network (e.g. TRX on TRC-20)
  is_active: boolean
  updated_by: string | null
  updated_at: string
}

export interface PlatformAsset {
  symbol: string
  name: string
  decimals: number
  coingecko_id: string | null
  icon_color: string | null
  icon_url: string | null
  sort_order: number
  is_active: boolean
  /** When set, this asset is a child of another asset (e.g. USDT_ERC20 → 'USDT').
   *  Children are hidden from user UI; the parent aggregates them. */
  group_symbol: string | null
  created_at: string
  updated_at: string
}

// ----------------------------------------------------------------
// UI / domain types
// ----------------------------------------------------------------

export interface AssetConfig {
  symbol: SupportedAsset
  name: string
  decimals: number
  coingeckoId?: string
}

export const ASSET_CONFIG: Record<SupportedAsset, AssetConfig> = {
  BTC: { symbol: 'BTC', name: 'Bitcoin', decimals: 8, coingeckoId: 'bitcoin' },
  ETH: { symbol: 'ETH', name: 'Ethereum', decimals: 8, coingeckoId: 'ethereum' },
  USDT: { symbol: 'USDT', name: 'Tether USD', decimals: 2, coingeckoId: 'tether' },
  BNB: { symbol: 'BNB', name: 'BNB', decimals: 8, coingeckoId: 'binancecoin' },
  DOGE: { symbol: 'DOGE', name: 'Dogecoin', decimals: 4, coingeckoId: 'dogecoin' },
  NGN: { symbol: 'NGN', name: 'Nigerian Naira', decimals: 2 },
}

// Wallet with parsed numeric values
export interface WalletDisplay extends Wallet {
  balanceNum: number
  lockedNum: number
  valueNGN?: number   // balance × NGN exchange rate
}
