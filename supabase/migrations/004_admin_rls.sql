-- ─────────────────────────────────────────────────────────────────
-- 004: Admin RLS policies + admin_logs access
-- Run this in Supabase Dashboard > SQL Editor
-- ─────────────────────────────────────────────────────────────────

-- Helper function — checks if the calling user is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- ── Profiles: admin can read and update all rows ─────────────────
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE
  USING (public.is_admin());

-- ── Wallets: admin can read all ──────────────────────────────────
CREATE POLICY "Admins can view all wallets"
  ON wallets FOR SELECT
  USING (public.is_admin());

-- ── Transactions: admin can read all ────────────────────────────
CREATE POLICY "Admins can view all transactions"
  ON transactions FOR SELECT
  USING (public.is_admin());

-- ── KYC submissions: admin can read and update all ───────────────
CREATE POLICY "Admins can view all KYC submissions"
  ON kyc_submissions FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can update KYC submissions"
  ON kyc_submissions FOR UPDATE
  USING (public.is_admin());

-- ── Platform settings: admin can update ─────────────────────────
CREATE POLICY "Admins can update platform settings"
  ON platform_settings FOR UPDATE
  USING (public.is_admin());

-- ── Admin logs: admin can read and insert ───────────────────────
CREATE POLICY "Admins can view admin logs"
  ON admin_logs FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert admin logs"
  ON admin_logs FOR INSERT
  WITH CHECK (public.is_admin());
