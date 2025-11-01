/*
  # Add delivery and order tracking columns to orders table

  1. New Columns
    - `delivery_address` (jsonb) - Store delivery address as JSON
    - `delivery_option` (text) - Store delivery option (next-day, 2-day)
    - `order_date` (timestamptz) - Store when order was placed
  
  2. Updates
    - Add default values where appropriate
    - Ensure columns are properly indexed for performance
*/

-- Add delivery_address column to store JSON delivery address
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'delivery_address'
  ) THEN
    ALTER TABLE orders ADD COLUMN delivery_address jsonb;
  END IF;
END $$;

-- Add delivery_option column for next-day/2-day delivery
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'delivery_option'
  ) THEN
    ALTER TABLE orders ADD COLUMN delivery_option text DEFAULT 'next-day';
  END IF;
END $$;

-- Add order_date column for when order was placed
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'order_date'
  ) THEN
    ALTER TABLE orders ADD COLUMN order_date timestamptz DEFAULT now();
  END IF;
END $$;

-- Add index for delivery_option for faster filtering
CREATE INDEX IF NOT EXISTS idx_orders_delivery_option ON orders(delivery_option);

-- Add index for order_date for faster sorting
CREATE INDEX IF NOT EXISTS idx_orders_order_date ON orders(order_date);