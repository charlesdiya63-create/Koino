-- ─────────────────────────────────────────────────────────────────
-- 003: Wallet initialisation + atomic financial operations
-- ─────────────────────────────────────────────────────────────────

-- 1. Create wallets for every supported asset when KYC is approved
-- ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.init_user_wallets(p_user_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO wallets (user_id, asset)
  VALUES
    (p_user_id, 'BTC'),
    (p_user_id, 'ETH'),
    (p_user_id, 'USDT'),
    (p_user_id, 'BNB'),
    (p_user_id, 'DOGE'),
    (p_user_id, 'NGN')
  ON CONFLICT (user_id, asset) DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_kyc_approved()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.kyc_status = 'approved' AND
     (OLD.kyc_status IS DISTINCT FROM 'approved') THEN
    PERFORM public.init_user_wallets(NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_kyc_approved ON public.profiles;
CREATE TRIGGER on_kyc_approved
  AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_kyc_approved();


-- 2. Atomic swap (debit from-wallet, credit to-wallet, insert transaction)
-- ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.perform_swap(
  p_user_id      UUID,
  p_from_asset   TEXT,
  p_from_amount  NUMERIC,
  p_to_asset     TEXT,
  p_to_amount    NUMERIC,
  p_exchange_rate NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance        NUMERIC;
  v_transaction_id UUID;
BEGIN
  SELECT balance INTO v_balance
  FROM wallets
  WHERE user_id = p_user_id AND asset = p_from_asset
  FOR UPDATE;

  IF v_balance IS NULL   THEN RAISE EXCEPTION 'wallet_not_found'; END IF;
  IF v_balance < p_from_amount THEN RAISE EXCEPTION 'insufficient_balance'; END IF;

  UPDATE wallets SET balance = balance - p_from_amount, updated_at = NOW()
  WHERE user_id = p_user_id AND asset = p_from_asset;

  UPDATE wallets SET balance = balance + p_to_amount, updated_at = NOW()
  WHERE user_id = p_user_id AND asset = p_to_asset;

  INSERT INTO transactions
    (user_id, type, status, from_asset, from_amount, to_asset, to_amount, exchange_rate, fee_amount, completed_at)
  VALUES
    (p_user_id, 'swap', 'completed', p_from_asset, p_from_amount, p_to_asset, p_to_amount, p_exchange_rate, 0, NOW())
  RETURNING id INTO v_transaction_id;

  RETURN v_transaction_id;
END;
$$;


-- 3. Atomic transfer (debit sender, credit recipient, insert both tx records)
-- ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.perform_transfer(
  p_sender_id    UUID,
  p_recipient_id UUID,
  p_asset        TEXT,
  p_amount       NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance        NUMERIC;
  v_transaction_id UUID;
BEGIN
  IF p_sender_id = p_recipient_id THEN RAISE EXCEPTION 'cannot_send_to_self'; END IF;

  IF EXISTS (SELECT 1 FROM profiles WHERE id = p_sender_id    AND is_active = false) THEN RAISE EXCEPTION 'sender_frozen';       END IF;
  IF EXISTS (SELECT 1 FROM profiles WHERE id = p_recipient_id AND is_active = false) THEN RAISE EXCEPTION 'recipient_unavailable'; END IF;

  SELECT balance INTO v_balance FROM wallets
  WHERE user_id = p_sender_id AND asset = p_asset FOR UPDATE;

  IF v_balance IS NULL        THEN RAISE EXCEPTION 'wallet_not_found'; END IF;
  IF v_balance < p_amount     THEN RAISE EXCEPTION 'insufficient_balance'; END IF;

  PERFORM balance FROM wallets WHERE user_id = p_recipient_id AND asset = p_asset FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'recipient_wallet_not_found'; END IF;

  UPDATE wallets SET balance = balance - p_amount, updated_at = NOW()
  WHERE user_id = p_sender_id AND asset = p_asset;

  UPDATE wallets SET balance = balance + p_amount, updated_at = NOW()
  WHERE user_id = p_recipient_id AND asset = p_asset;

  INSERT INTO transactions (user_id, type, status, from_asset, from_amount, counterparty_user_id, fee_amount, completed_at)
  VALUES (p_sender_id, 'send', 'completed', p_asset, p_amount, p_recipient_id, 0, NOW())
  RETURNING id INTO v_transaction_id;

  INSERT INTO transactions (user_id, type, status, to_asset, to_amount, counterparty_user_id, fee_amount, completed_at)
  VALUES (p_recipient_id, 'receive', 'completed', p_asset, p_amount, p_sender_id, 0, NOW());

  RETURN v_transaction_id;
END;
$$;


-- 4. Credit wallet (used after Stripe payment succeeds)
-- ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.credit_wallet(
  p_user_id     UUID,
  p_asset       TEXT,
  p_amount      NUMERIC,
  p_reference_id TEXT DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Idempotent: skip if transaction already exists for this reference
  IF p_reference_id IS NOT NULL AND
     EXISTS (SELECT 1 FROM transactions WHERE reference_id = p_reference_id) THEN
    RETURN;
  END IF;

  UPDATE wallets SET balance = balance + p_amount, updated_at = NOW()
  WHERE user_id = p_user_id AND asset = p_asset;

  INSERT INTO transactions (user_id, type, status, to_asset, to_amount, reference_id, fee_amount, completed_at)
  VALUES (p_user_id, 'buy', 'completed', p_asset, p_amount, p_reference_id, 0, NOW());
END;
$$;


-- 5. Debit wallet for sell (pending payout)
-- ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.debit_wallet_for_sell(
  p_user_id    UUID,
  p_asset      TEXT,
  p_amount     NUMERIC,
  p_fiat_amount NUMERIC
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance        NUMERIC;
  v_transaction_id UUID;
BEGIN
  SELECT balance INTO v_balance FROM wallets
  WHERE user_id = p_user_id AND asset = p_asset FOR UPDATE;

  IF v_balance IS NULL     THEN RAISE EXCEPTION 'wallet_not_found'; END IF;
  IF v_balance < p_amount  THEN RAISE EXCEPTION 'insufficient_balance'; END IF;

  UPDATE wallets SET balance = balance - p_amount, updated_at = NOW()
  WHERE user_id = p_user_id AND asset = p_asset;

  INSERT INTO transactions (user_id, type, status, from_asset, from_amount, to_asset, to_amount, fee_amount)
  VALUES (p_user_id, 'sell', 'pending', p_asset, p_amount, 'NGN', p_fiat_amount, 0)
  RETURNING id INTO v_transaction_id;

  RETURN v_transaction_id;
END;
$$;
