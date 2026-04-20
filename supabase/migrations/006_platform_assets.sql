-- ─────────────────────────────────────────────────────────────────
-- 006: Dynamic platform assets + network fees
-- ─────────────────────────────────────────────────────────────────

-- 1. Master assets table ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS platform_assets (
  symbol        VARCHAR(10) PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  decimals      SMALLINT NOT NULL DEFAULT 8,
  coingecko_id  VARCHAR(100),
  icon_color    VARCHAR(20),
  sort_order    INTEGER NOT NULL DEFAULT 100,
  is_active     BOOLEAN NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE platform_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read assets"
  ON platform_assets FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Admins can insert assets"
  ON platform_assets FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update assets"
  ON platform_assets FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Admins can delete assets"
  ON platform_assets FOR DELETE
  USING (public.is_admin());

-- Seed the existing assets to match ASSET_CONFIG in src/types/index.ts
INSERT INTO platform_assets (symbol, name, decimals, coingecko_id, icon_color, sort_order) VALUES
  ('BTC',  'Bitcoin',        8, 'bitcoin',     '#F7931A', 10),
  ('ETH',  'Ethereum',       8, 'ethereum',    '#627EEA', 20),
  ('USDT', 'Tether USD',     2, 'tether',      '#26A17B', 30),
  ('BNB',  'BNB',            8, 'binancecoin', '#F3BA2F', 40),
  ('DOGE', 'Dogecoin',       4, 'dogecoin',    '#C2A633', 50),
  ('NGN',  'Nigerian Naira', 2, NULL,          '#008753', 100)
ON CONFLICT (symbol) DO NOTHING;


-- 2. Extend deposit addresses with fee + active + min-withdrawal ──
ALTER TABLE platform_deposit_addresses
  ADD COLUMN IF NOT EXISTS network_fee    NUMERIC(28, 8) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS min_withdrawal NUMERIC(28, 8) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_active      BOOLEAN NOT NULL DEFAULT true;


-- 3. Auto-update updated_at on platform_assets ───────────────────
CREATE OR REPLACE FUNCTION public.touch_platform_assets_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS platform_assets_touch ON public.platform_assets;
CREATE TRIGGER platform_assets_touch
  BEFORE UPDATE ON public.platform_assets
  FOR EACH ROW EXECUTE FUNCTION public.touch_platform_assets_updated_at();
