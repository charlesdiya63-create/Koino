-- ============================================================
-- Koino Initial Schema
-- Paste this into Supabase Dashboard > SQL Editor and run it.
-- ============================================================

-- ----------------------------------------------------------------
-- TABLES
-- ----------------------------------------------------------------

-- Profiles: extends Supabase auth.users
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username VARCHAR(30) UNIQUE,
  display_name VARCHAR(100),
  phone VARCHAR(20) UNIQUE,
  avatar_url TEXT,
  role VARCHAR(20) NOT NULL DEFAULT 'user',          -- 'user' | 'admin'
  kyc_status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending' | 'submitted' | 'approved' | 'rejected'
  kyc_rejection_reason TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- KYC Submissions
CREATE TABLE IF NOT EXISTS kyc_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  id_document_url TEXT NOT NULL,
  selfie_url TEXT NOT NULL,
  id_type VARCHAR(50),          -- 'national_id' | 'passport' | 'drivers_license'
  id_number VARCHAR(100),
  full_name VARCHAR(200),
  date_of_birth DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',     -- 'pending' | 'approved' | 'rejected'
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Wallets: one per asset per user
CREATE TABLE IF NOT EXISTS wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  asset VARCHAR(10) NOT NULL,   -- 'BTC' | 'ETH' | 'USDT' | 'BNB' | 'DOGE' | 'NGN'
  balance NUMERIC(28, 8) NOT NULL DEFAULT 0,
  locked_balance NUMERIC(28, 8) NOT NULL DEFAULT 0,
  deposit_address TEXT,
  interest_enabled BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, asset)
);

-- Transactions: all financial activity
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id),
  type VARCHAR(30) NOT NULL,    -- 'buy' | 'sell' | 'swap' | 'send' | 'receive' | 'deposit' | 'withdrawal' | 'interest' | 'bill_payment' | 'card_debit'
  status VARCHAR(20) NOT NULL DEFAULT 'pending',     -- 'pending' | 'completed' | 'failed' | 'cancelled'
  from_asset VARCHAR(10),
  from_amount NUMERIC(28, 8),
  to_asset VARCHAR(10),
  to_amount NUMERIC(28, 8),
  fee_asset VARCHAR(10),
  fee_amount NUMERIC(28, 8) NOT NULL DEFAULT 0,
  exchange_rate NUMERIC(28, 8),
  reference_id VARCHAR(255),
  counterparty_user_id UUID REFERENCES profiles(id),
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Exchange Rates: cached rates refreshed every 60 seconds
CREATE TABLE IF NOT EXISTS exchange_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  base_asset VARCHAR(10) NOT NULL,
  quote_asset VARCHAR(10) NOT NULL,
  rate NUMERIC(28, 8) NOT NULL,
  source VARCHAR(50),
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(base_asset, quote_asset)
);

-- Platform Settings: key-value config managed by admin
CREATE TABLE IF NOT EXISTS platform_settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES profiles(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Admin Activity Log: immutable audit trail
CREATE TABLE IF NOT EXISTS admin_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES profiles(id),
  action VARCHAR(100) NOT NULL,
  target_user_id UUID REFERENCES profiles(id),
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------
-- INDEXES
-- ----------------------------------------------------------------

-- Wallet lookups by user+asset (most frequent query)
CREATE INDEX IF NOT EXISTS idx_wallets_user_asset ON wallets(user_id, asset);

-- Transaction history by user, sorted by date
CREATE INDEX IF NOT EXISTS idx_transactions_user_created ON transactions(user_id, created_at DESC);

-- Transaction status lookups for admin monitoring
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status, created_at DESC);

-- KYC queue for admin (oldest pending first)
CREATE INDEX IF NOT EXISTS idx_kyc_status_submitted ON kyc_submissions(status, submitted_at ASC);

-- Username lookups for @mention transfer (case-insensitive via lower())
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_username_lower ON profiles(LOWER(username));

-- Exchange rate lookups
CREATE INDEX IF NOT EXISTS idx_rates_base_quote ON exchange_rates(base_asset, quote_asset);

-- Counterparty transaction lookups (for receive notifications)
CREATE INDEX IF NOT EXISTS idx_transactions_counterparty ON transactions(counterparty_user_id, created_at DESC);

-- ----------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ----------------------------------------------------------------

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE kyc_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE exchange_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read and update their own row
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- Profiles: allow insert on registration (trigger handles this)
CREATE POLICY "Service role can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (true);

-- Wallets: users can only see their own wallets
CREATE POLICY "Users can view own wallets"
  ON wallets FOR SELECT
  USING (auth.uid() = user_id);

-- Transactions: users can see their own transactions (as sender or receiver)
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  USING (auth.uid() = user_id OR auth.uid() = counterparty_user_id);

-- KYC: users can view and insert their own submissions
CREATE POLICY "Users can view own KYC"
  ON kyc_submissions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can submit KYC"
  ON kyc_submissions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Exchange rates: readable by all authenticated users
CREATE POLICY "Authenticated users can read rates"
  ON exchange_rates FOR SELECT
  USING (auth.role() = 'authenticated');

-- Platform settings: readable by all authenticated users
CREATE POLICY "Authenticated users can read settings"
  ON platform_settings FOR SELECT
  USING (auth.role() = 'authenticated');

-- ----------------------------------------------------------------
-- DEFAULT PLATFORM SETTINGS
-- ----------------------------------------------------------------

INSERT INTO platform_settings (key, value, description) VALUES
  ('buy_fee_percent', '1.5', 'Platform fee percentage on buy transactions'),
  ('sell_fee_percent', '1.5', 'Platform fee percentage on sell transactions'),
  ('swap_spread_percent', '0.75', 'Exchange rate spread on swap transactions (Koino earns this)'),
  ('transfer_fee_flat_usdt', '0', 'Flat USDT fee on username transfers (0 = free)'),
  ('interest_rate_apy_usdt', '10', 'Annual percentage yield for USDT interest wallets'),
  ('kyc_required', 'true', 'Whether KYC is required before transactions'),
  ('maintenance_mode', 'false', 'Put platform in maintenance mode')
ON CONFLICT (key) DO NOTHING;
