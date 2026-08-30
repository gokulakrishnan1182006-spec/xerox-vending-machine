-- Add Razorpay columns to print_jobs table
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS razorpay_order_id text;
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS razorpay_payment_id text;
ALTER TABLE print_jobs ADD COLUMN IF NOT EXISTS razorpay_signature text;

-- Add Razorpay columns to transactions table
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS razorpay_order_id text;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS razorpay_payment_id text;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS razorpay_signature text;

-- Update payment_status CHECK to include 'failed' explicitly (already has pending, paid, failed)
-- Update transactions status CHECK to include 'failed' if not already
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_status_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_status_check
  CHECK (status IN ('pending', 'success', 'failed'));