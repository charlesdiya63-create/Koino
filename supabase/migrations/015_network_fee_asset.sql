-- ─────────────────────────────────────────────────────────────────
-- 015: Network fees are paid in the network's native gas token
--   • USDT on TRC-20 → fee in TRX
--   • USDT on ERC-20 → fee in ETH
--   • USDT on BEP-20 → fee in BNB
--   • BTC on Bitcoin → fee in BTC (same asset)
-- ─────────────────────────────────────────────────────────────────

-- 1. New column on platform_deposit_addresses ─────────────────────
ALTER TABLE platform_deposit_addresses
  ADD COLUMN IF NOT EXISTS fee_asset VARCHAR(10);

-- 2. Seed defaults based on network name ──────────────────────────
UPDATE platform_deposit_addresses SET fee_asset = 'BTC'   WHERE network ILIKE 'bitcoin%';
UPDATE platform_deposit_addresses SET fee_asset = 'ETH'   WHERE network ILIKE 'erc-20%'    OR network ILIKE 'ethereum%';
UPDATE platform_deposit_addresses SET fee_asset = 'TRX'   WHERE network ILIKE 'trc-20%'    OR network ILIKE 'tron%';
UPDATE platform_deposit_addresses SET fee_asset = 'BNB'   WHERE network ILIKE 'bep-20%'    OR network ILIKE 'binance%';
UPDATE platform_deposit_addresses SET fee_asset = 'SOL'   WHERE network ILIKE 'solana%';
UPDATE platform_deposit_addresses SET fee_asset = 'MATIC' WHERE network ILIKE 'polygon%';
UPDATE platform_deposit_addresses SET fee_asset = 'ADA'   WHERE network ILIKE 'cardano%';
UPDATE platform_deposit_addresses SET fee_asset = 'AVAX'  WHERE network ILIKE 'avalanche%';
UPDATE platform_deposit_addresses SET fee_asset = 'DOT'   WHERE network ILIKE 'polkadot%';
UPDATE platform_deposit_addresses SET fee_asset = 'LTC'   WHERE network ILIKE 'litecoin%';
UPDATE platform_deposit_addresses SET fee_asset = 'DOGE'  WHERE network ILIKE 'dogecoin%';
UPDATE platform_deposit_addresses SET fee_asset = 'XRP'   WHERE network ILIKE 'xrp%'       OR network ILIKE 'ripple%';
UPDATE platform_deposit_addresses SET fee_asset = 'XLM'   WHERE network ILIKE 'stellar%';
UPDATE platform_deposit_addresses SET fee_asset = 'ATOM'  WHERE network ILIKE 'cosmos%';
UPDATE platform_deposit_addresses SET fee_asset = 'NEAR'  WHERE network ILIKE 'near%';

-- Fallback: anything still NULL defaults to the base asset (same-chain)
UPDATE platform_deposit_addresses SET fee_asset = asset WHERE fee_asset IS NULL;


-- 3. Rewrite the withdrawal RPC to debit fee from fee_asset wallet ─
CREATE OR REPLACE FUNCTION public.perform_external_withdrawal(
  p_asset     TEXT,
  p_network   TEXT,
  p_amount    NUMERIC,
  p_address   TEXT,
  p_memo      TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id     UUID;
  v_child_asset TEXT;
  v_fee         NUMERIC;
  v_min         NUMERIC;
  v_fee_asset   TEXT;
  v_debit_asset TEXT;
  v_balance     NUMERIC;
  v_fee_balance NUMERIC;
  v_tx_id       UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'amount_must_be_positive'; END IF;
  IF p_address IS NULL OR length(trim(p_address)) < 5 THEN RAISE EXCEPTION 'invalid_address'; END IF;
  IF p_network IS NULL OR length(trim(p_network)) = 0 THEN RAISE EXCEPTION 'network_required'; END IF;

  -- Find the network config row
  SELECT pda.asset, pda.network_fee, pda.min_withdrawal, pda.fee_asset
    INTO v_child_asset, v_fee, v_min, v_fee_asset
  FROM platform_deposit_addresses pda
  LEFT JOIN platform_assets a ON a.symbol = pda.asset
  WHERE pda.network = p_network
    AND pda.is_active = true
    AND (
      pda.asset = upper(p_asset)
      OR a.group_symbol = upper(p_asset)
    )
  LIMIT 1;

  IF v_child_asset IS NULL THEN RAISE EXCEPTION 'no_config_for_asset_network'; END IF;

  v_fee         := coalesce(v_fee, 0);
  v_min         := coalesce(v_min, 0);
  v_debit_asset := upper(p_asset);
  v_fee_asset   := coalesce(v_fee_asset, v_debit_asset);

  IF v_min > 0 AND p_amount < v_min THEN RAISE EXCEPTION 'below_min_withdrawal'; END IF;

  IF v_fee_asset = v_debit_asset THEN
    -- Fee and amount come out of the same wallet
    SELECT balance INTO v_balance
    FROM wallets WHERE user_id = v_user_id AND asset = v_debit_asset FOR UPDATE;

    IF v_balance IS NULL THEN RAISE EXCEPTION 'wallet_not_found'; END IF;
    IF v_balance < (p_amount + v_fee) THEN RAISE EXCEPTION 'insufficient_balance'; END IF;

    UPDATE wallets
    SET balance = balance - (p_amount + v_fee), updated_at = NOW()
    WHERE user_id = v_user_id AND asset = v_debit_asset;
  ELSE
    -- Fee comes from a different wallet (e.g. TRX for USDT on TRC-20)
    SELECT balance INTO v_balance
    FROM wallets WHERE user_id = v_user_id AND asset = v_debit_asset FOR UPDATE;
    IF v_balance IS NULL   THEN RAISE EXCEPTION 'wallet_not_found'; END IF;
    IF v_balance < p_amount THEN RAISE EXCEPTION 'insufficient_balance'; END IF;

    IF v_fee > 0 THEN
      SELECT balance INTO v_fee_balance
      FROM wallets WHERE user_id = v_user_id AND asset = v_fee_asset FOR UPDATE;
      IF v_fee_balance IS NULL THEN RAISE EXCEPTION 'fee_wallet_not_found'; END IF;
      IF v_fee_balance < v_fee THEN RAISE EXCEPTION 'insufficient_fee_balance'; END IF;

      UPDATE wallets SET balance = balance - v_fee, updated_at = NOW()
      WHERE user_id = v_user_id AND asset = v_fee_asset;
    END IF;

    UPDATE wallets SET balance = balance - p_amount, updated_at = NOW()
    WHERE user_id = v_user_id AND asset = v_debit_asset;
  END IF;

  INSERT INTO transactions
    (user_id, type, status, from_asset, from_amount, fee_asset, fee_amount,
     metadata, completed_at)
  VALUES
    (v_user_id, 'withdrawal', 'completed', v_debit_asset, p_amount,
     v_fee_asset, v_fee,
     jsonb_build_object(
       'destination_address', trim(p_address),
       'network', p_network,
       'memo', NULLIF(trim(coalesce(p_memo, '')), ''),
       'deposit_config_asset', v_child_asset
     ),
     NOW())
  RETURNING id INTO v_tx_id;

  RETURN v_tx_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.perform_external_withdrawal(TEXT, TEXT, NUMERIC, TEXT, TEXT) TO authenticated;
