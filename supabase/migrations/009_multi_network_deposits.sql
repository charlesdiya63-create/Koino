-- ─────────────────────────────────────────────────────────────────
-- 009: Multi-network deposit addresses
-- Consolidate USDT_ERC20 / USDT_TRC20 / USDT_BEP20 into a single USDT
-- asset that can have multiple rows in platform_deposit_addresses
-- (one per network).
-- ─────────────────────────────────────────────────────────────────

BEGIN;

-- 1. Drop the seed USDT row (generic) before we change the PK.
--    The specific USDT_ERC20 etc. rows will replace it as (USDT, <network>).
DELETE FROM platform_deposit_addresses WHERE asset = 'USDT';

-- 2. Move to composite primary key (asset, network) so an asset can
--    have one row per supported network.
ALTER TABLE platform_deposit_addresses DROP CONSTRAINT platform_deposit_addresses_pkey;

-- Safety: fill any nulls and enforce NOT NULL on network
UPDATE platform_deposit_addresses SET network = 'default' WHERE network IS NULL;
ALTER TABLE platform_deposit_addresses ALTER COLUMN network SET NOT NULL;

ALTER TABLE platform_deposit_addresses ADD PRIMARY KEY (asset, network);

-- 3. Migrate the three USDT variants into USDT rows keyed by network
INSERT INTO platform_deposit_addresses
  (asset, network, address, memo, network_fee, min_withdrawal, is_active, updated_by, updated_at)
SELECT
  'USDT',
  CASE asset
    WHEN 'USDT_ERC20' THEN 'ERC-20'
    WHEN 'USDT_TRC20' THEN 'TRC-20'
    WHEN 'USDT_BEP20' THEN 'BEP-20'
  END AS network,
  address, memo, network_fee, min_withdrawal, is_active, updated_by, updated_at
FROM platform_deposit_addresses
WHERE asset IN ('USDT_ERC20', 'USDT_TRC20', 'USDT_BEP20');

-- 4. Remove the variant asset rows, deposit rows, and user wallets
DELETE FROM platform_deposit_addresses
  WHERE asset IN ('USDT_ERC20', 'USDT_TRC20', 'USDT_BEP20');

DELETE FROM wallets
  WHERE asset IN ('USDT_ERC20', 'USDT_TRC20', 'USDT_BEP20');

DELETE FROM platform_assets
  WHERE symbol IN ('USDT_ERC20', 'USDT_TRC20', 'USDT_BEP20');

-- 5. Re-activate the main USDT asset (it was left inactive in places)
UPDATE platform_assets SET is_active = true WHERE symbol = 'USDT';

COMMIT;
