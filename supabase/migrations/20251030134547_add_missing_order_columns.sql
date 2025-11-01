/*
  # Add missing columns to orders table

  1. Changes
    - Add delivery_address (jsonb) for storing delivery address details
    - Add billing_address (jsonb) for storing billing address details
    - Add delivery_option (text) for storing selected delivery method
    - Add notes (text) for order notes
*/

-- Add delivery_address column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'delivery_address'
  ) THEN
    ALTER TABLE orders ADD COLUMN delivery_address jsonb DEFAULT '{}'::jsonb;
  END IF;
END $$;

-- Add billing_address column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'billing_address'
  ) THEN
    ALTER TABLE orders ADD COLUMN billing_address jsonb DEFAULT '{}'::jsonb;
  END IF;
END $$;

-- Add delivery_option column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'delivery_option'
  ) THEN
    ALTER TABLE orders ADD COLUMN delivery_option text DEFAULT '';
  END IF;
END $$;

-- Add notes column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'orders' AND column_name = 'notes'
  ) THEN
    ALTER TABLE orders ADD COLUMN notes text DEFAULT '';
  END IF;
END $$;
