/*
# Create print jobs and transactions tables

## Overview
Sets up the database for the Xerox Vending Machine kiosk. Since this is a
public kiosk with no sign-in screen, the schema is single-tenant: no user_id
columns, and policies allow both anon and authenticated roles to read/write.

## New Tables

### print_jobs
Tracks every print job initiated at the kiosk.
- `id` (uuid, primary key)
- `copies` (integer, number of copies requested, min 1)
- `colour` (boolean, true = colour print, false = black & white)
- `unit_price` (numeric, price per copy in INR at time of job)
- `total_amount` (numeric, total cost in INR)
- `status` (text, current job status: pending, paid, printing, completed, cancelled)
- `created_at` (timestamptz, when the job was created)
- `completed_at` (timestamptz, when the job finished, nullable)

### transactions
Tracks payment transactions for print jobs.
- `id` (uuid, primary key)
- `print_job_id` (uuid, foreign key to print_jobs)
- `amount` (numeric, amount paid in INR)
- `method` (text, payment method e.g. upi, card, cash)
- `status` (text, transaction status: pending, success, failed)
- `created_at` (timestamptz, when the transaction was recorded)

## Security
- RLS enabled on both tables.
- Both tables allow anon + authenticated full CRUD because the kiosk is a
  shared public terminal with no user accounts.

## Important Notes
1. Status values are enforced by a CHECK constraint.
2. Unit price is stored per-job so historical jobs retain the price that was
   quoted at the time, even if rates change later.
3. Deleting a print job cascades to its transactions.
*/

CREATE TABLE IF NOT EXISTS print_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  copies integer NOT NULL CHECK (copies >= 1),
  colour boolean NOT NULL DEFAULT false,
  unit_price numeric(10,2) NOT NULL,
  total_amount numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'printing', 'completed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  print_job_id uuid NOT NULL REFERENCES print_jobs(id) ON DELETE CASCADE,
  amount numeric(10,2) NOT NULL,
  method text NOT NULL DEFAULT 'upi'
    CHECK (method IN ('upi', 'card', 'cash')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'success', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_print_jobs_status ON print_jobs(status);
CREATE INDEX IF NOT EXISTS idx_print_jobs_created_at ON print_jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_transactions_print_job_id ON transactions(print_job_id);

ALTER TABLE print_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- print_jobs policies (single-tenant, public kiosk)
DROP POLICY IF EXISTS "anon_select_print_jobs" ON print_jobs;
CREATE POLICY "anon_select_print_jobs" ON print_jobs FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_print_jobs" ON print_jobs;
CREATE POLICY "anon_insert_print_jobs" ON print_jobs FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_print_jobs" ON print_jobs;
CREATE POLICY "anon_update_print_jobs" ON print_jobs FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_print_jobs" ON print_jobs;
CREATE POLICY "anon_delete_print_jobs" ON print_jobs FOR DELETE
  TO anon, authenticated USING (true);

-- transactions policies (single-tenant, public kiosk)
DROP POLICY IF EXISTS "anon_select_transactions" ON transactions;
CREATE POLICY "anon_select_transactions" ON transactions FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_transactions" ON transactions;
CREATE POLICY "anon_insert_transactions" ON transactions FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_transactions" ON transactions;
CREATE POLICY "anon_update_transactions" ON transactions FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_transactions" ON transactions;
CREATE POLICY "anon_delete_transactions" ON transactions FOR DELETE
  TO anon, authenticated USING (true);
