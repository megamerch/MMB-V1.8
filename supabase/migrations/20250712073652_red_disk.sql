/*
  # Add tracking number column to orders table

  1. Changes
    - Add `tracking_number` column to `orders` table
    - Column is nullable text type for DPD tracking numbers
    - Uses IF NOT EXISTS to prevent errors if column already exists

  2. Security
    - No changes to RLS policies needed
    - Existing policies will cover the new column
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'tracking_number'
  ) THEN
    ALTER TABLE orders ADD COLUMN tracking_number text;
  END IF;
END $$;