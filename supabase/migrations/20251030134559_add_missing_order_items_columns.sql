/*
  # Add missing columns to order_items table

  1. Changes
    - Add product_id (text) for Stripe product ID
    - Add product_name (text) for product display name
    - Add product_description (text) for product description
*/

-- Add product_id column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' AND column_name = 'product_id'
  ) THEN
    ALTER TABLE order_items ADD COLUMN product_id text;
  END IF;
END $$;

-- Add product_name column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' AND column_name = 'product_name'
  ) THEN
    ALTER TABLE order_items ADD COLUMN product_name text;
  END IF;
END $$;

-- Add product_description column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' AND column_name = 'product_description'
  ) THEN
    ALTER TABLE order_items ADD COLUMN product_description text;
  END IF;
END $$;
