-- Migration: store the gross commission (policy amount x rate) next to the net commission
-- Run in the Supabase SQL Editor. Safe to run more than once.
--
-- Before running: export client_policies to CSV (Table Editor -> Export) and run CHECK 1 below,
-- then run it again afterwards: the numbers must not change.
--
-- What each column means after this migration:
--   discount                = amount - paid_amount                         (generated, already existed)
--   gross_commission_amount = amount x commission_rate                     (generated, NEW)
--   commission_amount       = max(0, gross - discount) = NET commission    (unchanged, saved by the app)
--
-- Nothing existing is updated or renamed. The gross value is computed by the database from the
-- rate each policy was saved with (commission_rate), never from today's rate table.
-- "No commission" policies are saved with rate 0, so their gross is 0.
-- Generated columns cannot be written: the app must not send them on insert/update.

-- Older databases may lack the discount column if migration-update-commission.sql was never run
ALTER TABLE client_policies
  ADD COLUMN IF NOT EXISTS discount DECIMAL(12, 2) GENERATED ALWAYS AS (amount - paid_amount) STORED;

ALTER TABLE client_policies
  ADD COLUMN IF NOT EXISTS gross_commission_amount DECIMAL(12, 2)
  GENERATED ALWAYS AS (ROUND(amount * commission_rate, 2)) STORED;

-- CHECK 1 (run before and after; results must be identical):
--   SELECT count(*), sum(amount), sum(paid_amount), sum(commission_amount) FROM client_policies;
--
-- CHECK 2 (read-only): policies whose saved net commission does not match gross - discount.
-- These were edited by hand or saved under older rules. Review them; do not "fix" them blindly.
--   SELECT id, policy_number, amount, paid_amount, commission_rate, no_commission,
--          gross_commission_amount, discount, commission_amount,
--          GREATEST(0, gross_commission_amount - discount) AS expected_net
--   FROM client_policies
--   WHERE commission_amount <> GREATEST(0, gross_commission_amount - discount)
--   ORDER BY id;
