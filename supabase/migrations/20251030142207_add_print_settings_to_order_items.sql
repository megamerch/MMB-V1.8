/*
  # Add print settings columns to order_items

  1. Changes
    - Add choke column for print choke setting (admin-only field)
    - Add enclosion column for print enclosure setting (admin-only field)
    - These fields store print settings that admins add after order is placed
    - Default to empty string so they can be updated later
*/

-- Add choke column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' AND column_name = 'choke'
  ) THEN
    ALTER TABLE order_items ADD COLUMN choke text DEFAULT '';
  END IF;
END $$;

-- Add enclosion column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_items' AND column_name = 'enclosion'
  ) THEN
    ALTER TABLE order_items ADD COLUMN enclosion text DEFAULT '';
  END IF;
END $$;
