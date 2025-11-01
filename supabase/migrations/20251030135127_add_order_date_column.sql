/*
  # Add order_date column to orders table

  1. Changes
    - Add order_date column to orders table for tracking when order was placed
    - Default to current timestamp
*/

-- Add order_date column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'order_date'
  ) THEN
    ALTER TABLE orders ADD COLUMN order_date timestamptz DEFAULT now();
  END IF;
END $$;
