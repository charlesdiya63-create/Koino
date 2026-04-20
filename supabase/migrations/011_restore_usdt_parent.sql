-- ─────────────────────────────────────────────────────────────────
-- 011: Restore USDT parent asset
-- The plain USDT row was removed from platform_assets, leaving the
-- three children (USDT_ERC20/TRC20/BEP20) orphaned — which in turn
-- hid them from the user UI (since the grouping logic only shows a
-- group when the parent exists).
-- ─────────────────────────────────────────────────────────────────

INSERT INTO platform_assets
  (symbol, name, decimals, coingecko_id, icon_color, sort_order, is_active, group_symbol)
VALUES
  ('USDT', 'Tether USD', 6, 'tether', '#26A17B', 30, true, NULL)
ON CONFLICT (symbol) DO UPDATE SET
  name         = EXCLUDED.name,
  is_active    = true,
  group_symbol = NULL,
  sort_order   = 30;
