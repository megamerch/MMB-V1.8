/*
  # Add customer notes column to order_items table

  1. Changes
    - Add `customer_notes` column to `order_items` table
    - Column allows text input for customer instructions per item
    - Column is nullable (optional field)

  2. Security
    - No changes to RLS policies needed
    - Existing policies will cover the new column
*/

-- Add customer_notes column to order_items table
ALTER TABLE order_items 
ADD COLUMN IF NOT EXISTS customer_notes text;