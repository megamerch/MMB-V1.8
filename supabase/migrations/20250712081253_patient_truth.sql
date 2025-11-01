/*
  # Add product information to order items

  1. Schema Changes
    - Add `product_id` column to `order_items` table to reference the product
    - Add `product_name` column to store the product name for historical reference
    - Add `product_description` column to store product description
    - Update existing records with default product information

  2. Data Migration
    - Set existing order items to use the default DTF Transfer product
    - Populate product_name and product_description for existing records

  3. Indexes
    - Add index on product_id for better query performance
*/

-- Add new columns to order_items table
DO $$
BEGIN
  -- Add product_id column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'product_id'
  ) THEN
    ALTER TABLE order_items ADD COLUMN product_id text;
  END IF;

  -- Add product_name column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'product_name'
  ) THEN
    ALTER TABLE order_items ADD COLUMN product_name text;
  END IF;

  -- Add product_description column if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'order_items' AND column_name = 'product_description'
  ) THEN
    ALTER TABLE order_items ADD COLUMN product_description text;
  END IF;
END $$;

-- Update existing order items with default product information
UPDATE order_items 
SET 
  product_id = 'prod_Sf5uxePybifxfd',
  product_name = 'DTF Transfer Sheet',
  product_description = 'Transfers Printed on a sheet 560x1000mm'
WHERE product_id IS NULL;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);

-- Add comments for documentation
COMMENT ON COLUMN order_items.product_id IS 'Reference to the product ID from stripe-config';
COMMENT ON COLUMN order_items.product_name IS 'Product name for historical reference';
COMMENT ON COLUMN order_items.product_description IS 'Product description for display purposes';