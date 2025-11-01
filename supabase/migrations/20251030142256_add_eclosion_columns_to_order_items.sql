/*
  # Add eclosion columns to order_items

  1. Changes
    - Add eclosion_mode column for print eclosion mode setting (admin-only field)
    - Add eclosion_type column for print eclosion type setting (admin-only field)
    - Add printer_assigned column for tracking which printer is assigned
    - These fields store print settings that admins add after order is placed
*/

-- Add printer_assigned column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' AND column_name = 'printer_assigned'
  ) THEN
    ALTER TABLE order_items ADD COLUMN printer_assigned text DEFAULT '';
  END IF;
END $$;

-- Add eclosion_mode column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' AND column_name = 'eclosion_mode'
  ) THEN
    ALTER TABLE order_items ADD COLUMN eclosion_mode text DEFAULT '';
  END IF;
END $$;

-- Add eclosion_type column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' AND column_name = 'eclosion_type'
  ) THEN
    ALTER TABLE order_items ADD COLUMN eclosion_type text DEFAULT '';
  END IF;
END $$;
