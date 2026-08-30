-- Add 'preparing' and 'sending' to print_status CHECK constraint
ALTER TABLE print_jobs DROP CONSTRAINT IF EXISTS print_jobs_print_status_check;
ALTER TABLE print_jobs ADD CONSTRAINT print_jobs_print_status_check
  CHECK (print_status IN ('queued', 'paid', 'preparing', 'sending', 'printing', 'completed', 'failed'));

-- Also update the status CHECK to include 'preparing' and 'sending'
ALTER TABLE print_jobs DROP CONSTRAINT IF EXISTS print_jobs_status_check;
ALTER TABLE print_jobs ADD CONSTRAINT print_jobs_status_check
  CHECK (status IN ('pending', 'paid', 'preparing', 'sending', 'printing', 'completed', 'cancelled', 'failed'));