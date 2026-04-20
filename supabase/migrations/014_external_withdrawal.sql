-- ─────────────────────────────────────────────────────────────────
-- 014: External withdrawal RPC
-- User picks an asset + network + amount + external destination
-- address. We look up the fee from platform_deposit_addresses
-- (admin-configured), debit the user's wallet by amount + fee,
-- and record a 'withdrawal' transaction.
-- ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.perform_external_withdrawal(
  p_asset     TEXT,   -- user-facing asset symbol (e.g. 'USDT' or 'BTC')
  p_network   TEXT,   -- network label (e.g. 'ERC-20', 'Bitcoin')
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
  v_user_id         UUID;
  v_child_asset     TEXT;   -- the symbol used in platform_deposit_addresses
  v_fee             NUMERIC;
  v_min             NUMERIC;
  v_debit_asset     TEXT;   -- the wallet symbol to actually debit
  v_balance         NUMERIC;
  v_total           NUMERIC;
  v_tx_id           UUID;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'unauthorized';
  END IF;

  -- Basic validation
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'amount_must_be_positive';
  END IF;
  IF p_address IS NULL OR length(trim(p_address)) < 5 THEN
    RAISE EXCEPTION 'invalid_address';
  END IF;
  IF p_network IS NULL OR length(trim(p_network)) = 0 THEN
    RAISE EXCEPTION 'network_required';
  END IF;

  -- Resolve the deposit-address config that matches this network.
  -- First try a direct match (ungrouped assets like BTC), then fall
  -- back to children whose group_symbol = p_asset (e.g. USDT parent
  -- with USDT_ERC20 children).
  SELECT pda.asset, pda.network_fee, pda.min_withdrawal
    INTO v_child_asset, v_fee, v_min
  FROM platform_deposit_addresses pda
  LEFT JOIN platform_assets a ON a.symbol = pda.asset
  WHERE pda.network = p_network
    AND pda.is_active = true
    AND (
      pda.asset = upper(p_asset)
      OR a.group_symbol = upper(p_asset)
    )
  LIMIT 1;

  IF v_child_asset IS NULL THEN
    RAISE EXCEPTION 'no_config_for_asset_network';
  END IF;

  v_fee := coalesce(v_fee, 0);
  v_min := coalesce(v_min, 0);

  IF v_min > 0 AND p_amount < v_min THEN
    RAISE EXCEPTION 'below_min_withdrawal';
  END IF;

  -- The wallet to debit is always the user-facing symbol (parent for groups)
  v_debit_asset := upper(p_asset);
  v_total := p_amount + v_fee;

  -- Lock the row and check balance
  SELECT balance INTO v_balance
  FROM wallets
  WHERE user_id = v_user_id AND asset = v_debit_asset
  FOR UPDATE;

  IF v_balance IS NULL THEN
    RAISE EXCEPTION 'wallet_not_found';
  END IF;
  IF v_balance < v_total THEN
    RAISE EXCEPTION 'insufficient_balance';
  END IF;

  -- Debit amount + fee
  UPDATE wallets
  SET balance = balance - v_total, updated_at = NOW()
  WHERE user_id = v_user_id AND asset = v_debit_asset;

  -- Record the transaction
  INSERT INTO transactions
    (user_id, type, status, from_asset, from_amount, fee_asset, fee_amount,
     metadata, completed_at)
  VALUES
    (v_user_id, 'withdrawal', 'completed', v_debit_asset, p_amount,
     v_debit_asset, v_fee,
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
