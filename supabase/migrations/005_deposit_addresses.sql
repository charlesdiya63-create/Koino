-- ─────────────────────────────────────────────────────────────────
-- 005: Platform-wide deposit addresses
-- One address per asset, shared by all users. Admins edit these.
-- Run this in Supabase Dashboard > SQL Editor
-- ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS platform_deposit_addresses (
  asset        VARCHAR(10) PRIMARY KEY,
  address      TEXT,
  network      VARCHAR(50),   -- e.g. 'Bitcoin', 'ERC-20', 'BEP-20', 'TRC-20'
  memo         TEXT,          -- optional memo/tag (for XRP, BNB, etc.)
  updated_by   UUID REFERENCES profiles(id),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE platform_deposit_addresses ENABLE ROW LEVEL SECURITY;

-- Any authenticated user can read (needed by the Receive page)
CREATE POLICY "Authenticated users can read deposit addresses"
  ON platform_deposit_addresses FOR SELECT
  USING (auth.role() = 'authenticated');

-- Only admins can update
CREATE POLICY "Admins can update deposit addresses"
  ON platform_deposit_addresses FOR UPDATE
  USING (public.is_admin());

-- Only admins can insert (used on first-time seeding if row is missing)
CREATE POLICY "Admins can insert deposit addresses"
  ON platform_deposit_addresses FOR INSERT
  WITH CHECK (public.is_admin());

-- Seed empty rows for every supported crypto asset
INSERT INTO platform_deposit_addresses (asset, network) VALUES
  ('BTC',  'Bitcoin'),
  ('ETH',  'ERC-20'),
  ('USDT', 'ERC-20'),
  ('BNB',  'BEP-20'),
  ('DOGE', 'Dogecoin')
ON CONFLICT (asset) DO NOTHING;
