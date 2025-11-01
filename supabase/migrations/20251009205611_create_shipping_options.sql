/*
  # Shipping Options Management

  1. New Tables
    - `shipping_options`
      - `id` (uuid, primary key)
      - `name` (text) - Display name (e.g., "DPD Next Day")
      - `code` (text) - Unique identifier code (e.g., "dpd-next-day")
      - `price` (numeric) - Shipping price in GBP
      - `description` (text) - Optional description
      - `is_active` (boolean) - Whether this option is available
      - `sort_order` (integer) - Display order
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on shipping_options table
    - Everyone can read active shipping options
    - Only admins can manage shipping options

  3. Initial Data
    - Populate with current shipping options based on existing orders
*/

-- Create shipping_options table
CREATE TABLE IF NOT EXISTS shipping_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0.00,
  description text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE shipping_options ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can view active shipping options
DROP POLICY IF EXISTS "Anyone can view active shipping options" ON shipping_options;
CREATE POLICY "Anyone can view active shipping options"
  ON shipping_options
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Policy: Admins can view all shipping options
DROP POLICY IF EXISTS "Admins can view all shipping options" ON shipping_options;
CREATE POLICY "Admins can view all shipping options"
  ON shipping_options
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Policy: Admins can insert shipping options
DROP POLICY IF EXISTS "Admins can insert shipping options" ON shipping_options;
CREATE POLICY "Admins can insert shipping options"
  ON shipping_options
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Policy: Admins can update shipping options
DROP POLICY IF EXISTS "Admins can update shipping options" ON shipping_options;
CREATE POLICY "Admins can update shipping options"
  ON shipping_options
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Policy: Admins can delete shipping options
DROP POLICY IF EXISTS "Admins can delete shipping options" ON shipping_options;
CREATE POLICY "Admins can delete shipping options"
  ON shipping_options
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Insert initial shipping options based on current usage
INSERT INTO shipping_options (name, code, price, description, is_active, sort_order) VALUES
  ('Collect in Person', 'collect-in-person', 0.00, 'Free collection from our premises', true, 1),
  ('DPD Next Day', 'dpd-next-day', 7.39, 'Next working day delivery by DPD', true, 2),
  ('DPD Pre-12', 'dpd-pre12', 11.25, 'Delivery before 12pm next working day', true, 3),
  ('DPD Saturday', 'dpd-saturday', 13.95, 'Saturday delivery service', true, 4),
  ('Ship with Current', 'ship-with-current', 0.00, 'Ship with your current order', true, 5)
ON CONFLICT (code) DO NOTHING;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_shipping_options_active ON shipping_options(is_active);
CREATE INDEX IF NOT EXISTS idx_shipping_options_sort_order ON shipping_options(sort_order);