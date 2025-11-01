/*
  # Add Choke Field to Order Items

  1. Changes
    - Add `choke` column to `order_items` table to store choke number (1-15)
    - This tracks the choke setting used for printing each item
    - Enables consistent reordering with same print settings
  
  2. Notes
    - Choke is nullable to allow gradual adoption
    - Values should be between 1-15 based on business requirements
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'choke'
  ) THEN
    ALTER TABLE order_items ADD COLUMN choke integer;
  END IF;
END $$;