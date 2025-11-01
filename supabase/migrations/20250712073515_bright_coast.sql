/*
  # Add printer_assigned column to order_items table

  1. Changes
    - Add `printer_assigned` column to `order_items` table
    - Column type: text (nullable)
    - Allows tracking which printer was used for each order item

  2. Security
    - No RLS changes needed as existing policies will apply
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'printer_assigned'
  ) THEN
    ALTER TABLE order_items ADD COLUMN printer_assigned text;
  END IF;
END $$;