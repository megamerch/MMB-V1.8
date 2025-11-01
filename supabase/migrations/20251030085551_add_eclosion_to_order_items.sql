/*
  # Add Eclosion Feature to Order Items

  1. Changes
    - Add `eclosion_mode` column to `order_items` table
      - Values: 'Normal', 'Off', 'Light', 'Depth', 'Super'
    - Add `eclosion_type` column to `order_items` table
      - Values: 'Fog Type', 'Strong A', 'Strong B', 'Fix Type', 'Rand Type', 'Asymmetry'
    
  2. Details
    - Both columns are optional (nullable)
    - Default values are NULL (no selection required)
    - Columns positioned after `choke` column
    - No RLS changes needed (inherits from table)
*/

-- Add eclosion_mode column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'eclosion_mode'
  ) THEN
    ALTER TABLE order_items ADD COLUMN eclosion_mode text;
  END IF;
END $$;

-- Add eclosion_type column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'eclosion_type'
  ) THEN
    ALTER TABLE order_items ADD COLUMN eclosion_type text;
  END IF;
END $$;
