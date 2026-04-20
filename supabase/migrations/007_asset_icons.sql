-- ─────────────────────────────────────────────────────────────────
-- 007: Asset icons — icon_url column + public storage bucket
-- ─────────────────────────────────────────────────────────────────

-- 1. Column to store the icon URL on platform_assets ──────────────
ALTER TABLE platform_assets
  ADD COLUMN IF NOT EXISTS icon_url TEXT;

-- 2. Public bucket for asset icons ────────────────────────────────
-- Anyone can read (needed so user wallet UI can load icons),
-- only admins can write.
INSERT INTO storage.buckets (id, name, public)
VALUES ('asset-icons', 'asset-icons', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies
DROP POLICY IF EXISTS "Anyone can view asset icons"      ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload asset icons"    ON storage.objects;
DROP POLICY IF EXISTS "Admins can update asset icons"    ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete asset icons"    ON storage.objects;

CREATE POLICY "Anyone can view asset icons"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'asset-icons');

CREATE POLICY "Admins can upload asset icons"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'asset-icons' AND public.is_admin());

CREATE POLICY "Admins can update asset icons"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'asset-icons' AND public.is_admin());

CREATE POLICY "Admins can delete asset icons"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'asset-icons' AND public.is_admin());
