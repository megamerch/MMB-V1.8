/*
  # Add billing address to orders table

  1. New Columns
    - `billing_address` (jsonb) - stores billing address information
  
  2. Changes
    - Add billing_address column to orders table for storing billing information separately from delivery address
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'billing_address'
  ) THEN
    ALTER TABLE orders ADD COLUMN billing_address jsonb;
  END IF;
END $$;