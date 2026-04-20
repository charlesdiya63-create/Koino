-- ─────────────────────────────────────────────────────────────────
-- 012: Admin RPCs — list users with email, adjust user balance
-- ─────────────────────────────────────────────────────────────────

-- 1. List users (joins profiles with auth.users so email is searchable) ─
CREATE OR REPLACE FUNCTION public.admin_list_users(
  p_search      TEXT    DEFAULT NULL,
  p_kyc_status  TEXT    DEFAULT NULL,
  p_active      TEXT    DEFAULT NULL,    -- 'active' | 'frozen' | null
  p_limit       INT     DEFAULT 200
)
RETURNS TABLE (
  id            UUID,
  email         TEXT,
  username      VARCHAR(30),
  display_name  VARCHAR(100),
  role          VARCHAR(20),
  kyc_status    VARCHAR(20),
  is_active     BOOLEAN,
  created_at    TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    u.email::TEXT,
    p.username,
    p.display_name,
    p.role,
    p.kyc_status,
    p.is_active,
    p.created_at
  FROM profiles p
  LEFT JOIN auth.users u ON u.id = p.id
  WHERE p.role = 'user'
    AND (p_kyc_status IS NULL OR p.kyc_status = p_kyc_status)
    AND (
      p_active IS NULL
      OR (p_active = 'active'  AND p.is_active = true)
      OR (p_active = 'frozen'  AND p.is_active = false)
    )
    AND (
      p_search IS NULL
      OR p.username     ILIKE '%' || p_search || '%'
      OR p.display_name ILIKE '%' || p_search || '%'
      OR u.email        ILIKE '%' || p_search || '%'
    )
  ORDER BY p.created_at DESC
  LIMIT p_limit;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_list_users(TEXT, TEXT, TEXT, INT) TO authenticated;

-- 2. Adjust a user's wallet balance (admin credit/debit) ───────────────
CREATE OR REPLACE FUNCTION public.admin_adjust_balance(
  p_user_id UUID,
  p_asset   TEXT,
  p_amount  NUMERIC,   -- signed: positive = credit, negative = debit
  p_reason  TEXT
)
RETURNS UUID           -- the newly-inserted transaction_id
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id        UUID;
  v_tx_id           UUID;
  v_new_balance     NUMERIC;
  v_tx_type         TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  v_admin_id := auth.uid();

  IF p_amount = 0 THEN
    RAISE EXCEPTION 'amount_cannot_be_zero';
  END IF;

  IF p_reason IS NULL OR length(trim(p_reason)) < 4 THEN
    RAISE EXCEPTION 'reason_required';
  END IF;

  -- Ensure wallet exists
  INSERT INTO wallets (user_id, asset)
  VALUES (p_user_id, upper(p_asset))
  ON CONFLICT (user_id, asset) DO NOTHING;

  -- Apply the adjustment and capture resulting balance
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

  -- Record the transaction
  v_tx_type := CASE WHEN p_amount > 0 THEN 'deposit' ELSE 'withdrawal' END;

  IF p_amount > 0 THEN
    INSERT INTO transactions
      (user_id, type, status, to_asset, to_amount, fee_amount, metadata, completed_at)
    VALUES
      (p_user_id, v_tx_type, 'completed', upper(p_asset), p_amount, 0,
       jsonb_build_object(
         'source', 'admin_adjustment',
         'admin_id', v_admin_id,
         'reason', p_reason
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
         'reason', p_reason
       ),
       NOW())
    RETURNING id INTO v_tx_id;
  END IF;

  -- Admin audit log
  INSERT INTO admin_logs (admin_id, action, target_user_id, details)
  VALUES (v_admin_id, 'balance_adjust', p_user_id, jsonb_build_object(
    'asset', upper(p_asset),
    'amount', p_amount,
    'reason', p_reason,
    'transaction_id', v_tx_id,
    'new_balance', v_new_balance
  ));

  RETURN v_tx_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.admin_adjust_balance(UUID, TEXT, NUMERIC, TEXT) TO authenticated;
