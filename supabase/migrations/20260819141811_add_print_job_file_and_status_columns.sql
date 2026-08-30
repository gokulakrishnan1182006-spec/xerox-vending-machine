/*
# Add file and status columns to print_jobs

## Overview
Extends the print_jobs table to support the real print-job architecture:
storing the uploaded file details, separating payment status from print
status, and tracking the print bridge communication.

## Changes to print_jobs
- `file_name` (text, nullable) — name of the uploaded PDF
- `file_path` (text, nullable) — path in the documents storage bucket
- `page_count` (integer, nullable) — number of pages in the document
- `total_pages` (integer, nullable) — total pages including copies
- `payment_status` (text, default 'pending') — pending, paid, failed
- `print_status` (text, default 'queued') — queued, paid, printing, completed, failed
- `bridge_error` (text, nullable) — error message if the print bridge fails
- `updated_at` (timestamptz, default now()) — last status change

## Security
- No RLS changes; existing policies remain in place.
- The status CHECK constraint on print_jobs.status is replaced to allow
  the new 'failed' value for print_status tracking.

## Important Notes
1. The existing `status` column is kept for backward compatibility but the
   app now uses `print_status` and `payment_status` separately.
2. The CHECK constraint on `status` is dropped and recreated to add 'failed'.
3. A trigger updates `updated_at` automatically on row update.
*/

-- Add new columns
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS file_name text;
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS file_path text;
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS page_count integer;
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS total_pages integer;
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending'
  CHECK (payment_status IN ('pending', 'paid', 'failed'));
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS print_status text NOT NULL DEFAULT 'queued'
  CHECK (print_status IN ('queued', 'paid', 'printing', 'completed', 'failed'));
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS bridge_error text;
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Update the existing status CHECK to include 'failed'
ALTER TABLE print_jobs DROP CONSTRAINT IF EXISTS print_jobs_status_check;
ALTER TABLE print_jobs ADD CONSTRAINT print_jobs_status_check
  CHECK (status IN ('pending', 'paid', 'printing', 'completed', 'cancelled', 'failed'));

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS print_jobs_updated_at ON print_jobs;
CREATE TRIGGER print_jobs_updated_at
  BEFORE UPDATE ON print_jobs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
