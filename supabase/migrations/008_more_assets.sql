-- ─────────────────────────────────────────────────────────────────
-- 008: Seed major crypto assets + USDT network variants +
--      dynamic wallet initialisation
-- ─────────────────────────────────────────────────────────────────

-- 1. Seed a broad set of major crypto assets ─────────────────────
INSERT INTO platform_assets (symbol, name, decimals, coingecko_id, icon_color, sort_order, is_active) VALUES
  ('SOL',   'Solana',            9,  'solana',        '#9945FF', 25,  true),
  ('USDC',  'USD Coin',          6,  'usd-coin',      '#2775CA', 31,  true),
  ('XRP',   'XRP',               6,  'ripple',        '#23292F', 55,  true),
  ('ADA',   'Cardano',           6,  'cardano',       '#0033AD', 60,  true),
  ('TRX',   'Tron',              6,  'tron',          '#FF060A', 65,  true),
  ('MATIC', 'Polygon',           6,  'matic-network', '#8247E5', 70,  true),
  ('AVAX',  'Avalanche',         8,  'avalanche-2',   '#E84142', 75,  true),
  ('DOT',   'Polkadot',          8,  'polkadot',      '#E6007A', 80,  true),
  ('LTC',   'Litecoin',          8,  'litecoin',      '#A6A9AA', 85,  true),
  ('LINK',  'Chainlink',         8,  'chainlink',     '#2A5ADA', 90,  true),
  ('ATOM',  'Cosmos',            6,  'cosmos',        '#2E3148', 95,  true),
  ('UNI',   'Uniswap',           8,  'uniswap',       '#FF007A', 110, true),
  ('XLM',   'Stellar',           7,  'stellar',       '#14B6E7', 115, true),
  ('SHIB',  'Shiba Inu',         8,  'shiba-inu',     '#F00500', 120, true),
  ('NEAR',  'NEAR Protocol',     8,  'near',          '#000000', 125, true)
ON CONFLICT (symbol) DO NOTHING;

-- 2. USDT network variants ────────────────────────────────────────
INSERT INTO platform_assets (symbol, name, decimals, coingecko_id, icon_color, sort_order, is_active) VALUES
  ('USDT_ERC20', 'Tether (ERC-20)', 6, 'tether', '#26A17B', 32, true),
  ('USDT_TRC20', 'Tether (TRC-20)', 6, 'tether', '#26A17B', 33, true),
  ('USDT_BEP20', 'Tether (BEP-20)', 6, 'tether', '#26A17B', 34, true)
ON CONFLICT (symbol) DO NOTHING;

-- 3. Seed matching deposit-address rows (addresses blank until admin fills) ──
INSERT INTO platform_deposit_addresses (asset, network) VALUES
  ('SOL',         'Solana'),
  ('USDC',        'ERC-20'),
  ('XRP',         'XRP Ledger'),
  ('ADA',         'Cardano'),
  ('TRX',         'Tron'),
  ('MATIC',       'Polygon'),
  ('AVAX',        'Avalanche C-Chain'),
  ('DOT',         'Polkadot'),
  ('LTC',         'Litecoin'),
  ('LINK',        'ERC-20'),
  ('ATOM',        'Cosmos'),
  ('UNI',         'ERC-20'),
  ('XLM',         'Stellar'),
  ('SHIB',        'ERC-20'),
  ('NEAR',        'NEAR Protocol'),
  ('USDT_ERC20',  'ERC-20'),
  ('USDT_TRC20',  'TRC-20'),
  ('USDT_BEP20',  'BEP-20')
ON CONFLICT (asset) DO NOTHING;

-- 4. Make wallet initialisation dynamic ───────────────────────────
-- Replaces the hardcoded 5-asset INSERT with a query over platform_assets.
CREATE OR REPLACE FUNCTION public.init_user_wallets(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO wallets (user_id, asset)
  SELECT p_user_id, symbol
  FROM platform_assets
  WHERE is_active = true
  ON CONFLICT (user_id, asset) DO NOTHING;
END;
$$;

-- 5. One-shot: create missing wallets for every existing user ─────
CREATE OR REPLACE FUNCTION public.sync_wallets_for_all_users()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO wallets (user_id, asset)
  SELECT p.id, a.symbol
  FROM profiles p
  CROSS JOIN platform_assets a
  WHERE a.is_active = true
    AND p.kyc_status = 'approved'
  ON CONFLICT (user_id, asset) DO NOTHING;
END;
$$;

-- Allow admins to call the sync function from the client
GRANT EXECUTE ON FUNCTION public.sync_wallets_for_all_users() TO authenticated;

-- 6. Run it once now so every existing approved user gets wallets for the new assets
SELECT public.sync_wallets_for_all_users();
