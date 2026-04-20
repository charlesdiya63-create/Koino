-- ─────────────────────────────────────────────────────────────────
-- 010: Asset groups — admin sees child variants (USDT_ERC20 etc.)
-- while users see a single grouped "USDT" asset.
-- ─────────────────────────────────────────────────────────────────

BEGIN;

-- 1. Group membership — a child asset points to its parent via group_symbol
ALTER TABLE platform_assets
  ADD COLUMN IF NOT EXISTS group_symbol VARCHAR(10);

CREATE INDEX IF NOT EXISTS idx_platform_assets_group
  ON platform_assets(group_symbol);

-- 2. Re-create the three USDT network variants as children of USDT
INSERT INTO platform_assets
  (symbol, name, decimals, coingecko_id, icon_color, sort_order, is_active, group_symbol)
VALUES
  ('USDT_ERC20', 'Tether (ERC-20)', 6, 'tether', '#26A17B', 32, true, 'USDT'),
  ('USDT_TRC20', 'Tether (TRC-20)', 6, 'tether', '#26A17B', 33, true, 'USDT'),
  ('USDT_BEP20', 'Tether (BEP-20)', 6, 'tether', '#26A17B', 34, true, 'USDT')
ON CONFLICT (symbol) DO UPDATE SET
  is_active = true,
  group_symbol = 'USDT';

-- 3. Move the (USDT, ERC-20) / (USDT, TRC-20) / (USDT, BEP-20)
--    deposit rows into their corresponding child assets.
INSERT INTO platform_deposit_addresses
  (asset, network, address, memo, network_fee, min_withdrawal, is_active, updated_by, updated_at)
SELECT
  CASE network
    WHEN 'ERC-20' THEN 'USDT_ERC20'
    WHEN 'TRC-20' THEN 'USDT_TRC20'
    WHEN 'BEP-20' THEN 'USDT_BEP20'
  END AS new_asset,
  network, address, memo, network_fee, min_withdrawal, is_active, updated_by, updated_at
FROM platform_deposit_addresses
WHERE asset = 'USDT'
  AND network IN ('ERC-20', 'TRC-20', 'BEP-20')
ON CONFLICT (asset, network) DO UPDATE SET
  address        = EXCLUDED.address,
  memo           = EXCLUDED.memo,
  network_fee    = EXCLUDED.network_fee,
  min_withdrawal = EXCLUDED.min_withdrawal,
  is_active      = EXCLUDED.is_active,
  updated_by     = EXCLUDED.updated_by,
  updated_at     = EXCLUDED.updated_at;

-- 4. Delete the old (USDT, network) rows — children own them now
DELETE FROM platform_deposit_addresses
  WHERE asset = 'USDT'
    AND network IN ('ERC-20', 'TRC-20', 'BEP-20');

-- 5. Keep USDT itself active as the group parent
UPDATE platform_assets SET is_active = true WHERE symbol = 'USDT';

-- 6. Only *parents / ungrouped* assets get their own wallet rows.
--    Balances for grouped assets aggregate on the parent (e.g. USDT).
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
    AND group_symbol IS NULL
  ON CONFLICT (user_id, asset) DO NOTHING;
END;
$$;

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
    AND a.group_symbol IS NULL
    AND p.kyc_status = 'approved'
  ON CONFLICT (user_id, asset) DO NOTHING;
END;
$$;

-- 7. Remove any child-asset wallet rows (from earlier migrations that
--    may have created USDT_ERC20 etc. wallets). Parent wallet is unchanged.
DELETE FROM wallets
  WHERE asset IN ('USDT_ERC20', 'USDT_TRC20', 'USDT_BEP20');

-- 8. Re-run sync to ensure every user has the ungrouped-asset wallets
SELECT public.sync_wallets_for_all_users();

COMMIT;
