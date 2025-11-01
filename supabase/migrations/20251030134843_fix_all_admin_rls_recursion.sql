/*
  # Fix Admin RLS Recursion in All Tables

  1. Problem
    - Admin policies that check profiles table cause infinite recursion
    - Affects: orders, order_items, shipping_options, etc.

  2. Solution
    - Simplify admin policies or remove them
    - Use service role key for admin operations instead
*/

-- Fix orders table policies
DROP POLICY IF EXISTS "Admins can read all orders" ON orders;
DROP POLICY IF EXISTS "Admins can update all orders" ON orders;

-- Recreate without admin checks (users can only access their own orders)
DROP POLICY IF EXISTS "Users can read own orders" ON orders;
DROP POLICY IF EXISTS "Users can insert own orders" ON orders;
DROP POLICY IF EXISTS "Users can update own orders" ON orders;

CREATE POLICY "Users can read own orders"
  ON orders
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own orders"
  ON orders
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own orders"
  ON orders
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Fix order_items table policies
DROP POLICY IF EXISTS "Admins can read all order items" ON order_items;

DROP POLICY IF EXISTS "Users can read own order items" ON order_items;
DROP POLICY IF EXISTS "Users can insert own order items" ON order_items;

CREATE POLICY "Users can read own order items"
  ON order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own order items"
  ON order_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Fix shipping_options policies - remove admin checks that reference profiles
DROP POLICY IF EXISTS "Admins can view all shipping options" ON shipping_options;
DROP POLICY IF EXISTS "Admins can insert shipping options" ON shipping_options;
DROP POLICY IF EXISTS "Admins can update shipping options" ON shipping_options;
DROP POLICY IF EXISTS "Admins can delete shipping options" ON shipping_options;

-- Keep only the public read policy for shipping options
DROP POLICY IF EXISTS "Anyone can view active shipping options" ON shipping_options;

CREATE POLICY "Anyone can view active shipping options"
  ON shipping_options
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Note: Admin operations on shipping_options should use service role key
