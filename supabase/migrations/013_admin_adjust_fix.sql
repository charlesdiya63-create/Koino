-- ─────────────────────────────────────────────────────────────────
-- 013: Fixes to admin_adjust_balance
--   • reason is now optional
--   • forbidden errors include auth.uid so we can diagnose session issues
-- ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.admin_adjust_balance(
  p_user_id UUID,
  p_asset   TEXT,
  p_amount  NUMERIC,
  p_reason  TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id        UUID;
  v_tx_id           UUID;
  v_new_balance     NUMERIC;
  v_tx_type         TEXT;
  v_caller_role     TEXT;
  v_clean_reason    TEXT;
BEGIN
  v_admin_id := auth.uid();

  -- Diagnostic: if auth.uid() didn't come through, we'll see it in the error
  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'forbidden: no auth context (auth.uid is NULL)';
  END IF;

  -- Check admin role directly here for a clearer error message
  SELECT role INTO v_caller_role FROM profiles WHERE id = v_admin_id;
  IF v_caller_role IS NULL THEN
    RAISE EXCEPTION 'forbidden: no profile found for auth.uid=%', v_admin_id;
  END IF;
  IF v_caller_role <> 'admin' THEN
    RAISE EXCEPTION 'forbidden: caller role is "%" not admin (auth.uid=%)', v_caller_role, v_admin_id;
  END IF;

  IF p_amount = 0 THEN
    RAISE EXCEPTION 'amount_cannot_be_zero';
  END IF;

  -- Reason is optional; clean it up or fall back to a default label
  v_clean_reason := NULLIF(trim(coalesce(p_reason, '')), '');
  IF v_clean_reason IS NULL THEN
    v_clean_reason := 'Admin balance adjustment';
  END IF;

  -- Ensure wallet exists
  INSERT INTO wallets (user_id, asset)
  VALUES (p_user_id, upper(p_asset))
  ON CONFLICT (user_id, asset) DO NOTHING;

  UPDATE wallets
  SET balance = balance + p_amount, updated_at = NOW()
  WHERE user_id = p_user_id AND asset = upper(p_asset)
  RETURNING balance INTO v_new_balance;

  IF v_new_balance IS NULL THEN
    RAISE EXCEPTION 'wallet_not_found';
  END IF;

  IF v_new_balance < 0 THEN
    RAISE EXCEPTION 'would_go_negative';
  END IF;

  v_tx_type := CASE WHEN p_amount > 0 THEN 'deposit' ELSE 'withdrawal' END;

  IF p_amount > 0 THEN
    INSERT INTO transactions
      (user_id, type, status, to_asset, to_amount, fee_amount, metadata, completed_at)
    VALUES
      (p_user_id, v_tx_type, 'completed', upper(p_asset), p_amount, 0,
       jsonb_build_object(
         'source', 'admin_adjustment',
         'admin_id', v_admin_id,
         'reason', v_clean_reason
       ),
       NOW())
    RETURNING id INTO v_tx_id;
  ELSE
    INSERT INTO transactions
      (user_id, type, status, from_asset, from_amount, fee_amount, metadata, completed_at)
    VALUES
      (p_user_id, v_tx_type, 'completed', upper(p_asset), abs(p_amount), 0,
       jsonb_build_object(
         'source', 'admin_adjustment',
         'admin_id', v_admin_id,
         'reason', v_clean_reason
       ),
       NOW())
    RETURNING id INTO v_tx_id;
  END IF;

  INSERT INTO admin_logs (admin_id, action, target_user_id, details)
  VALUES (v_admin_id, 'balance_adjust', p_user_id, jsonb_build_object(
    'asset', upper(p_asset),
    'amount', p_amount,
    'reason', v_clean_reason,
    'transaction_id', v_tx_id,
    'new_balance', v_new_balance
  ));

  RETURN v_tx_id;
END;
$$;

-- Keep old 4-arg signature grant working and add the new default
REVOKE ALL ON FUNCTION public.admin_adjust_balance(UUID, TEXT, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_adjust_balance(UUID, TEXT, NUMERIC, TEXT) TO authenticated;
