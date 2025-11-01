/*
  # Add Admin-Only Deletion Policies
  
  1. Security Changes
    - Add DELETE policy for orders table (admin only)
    - Add DELETE policy for order_items table (admin only)
    - Replace ALL policy for saved_files with explicit policies
    - Replace ALL policy for user_folders with explicit policies
  
  2. Important Notes
    - Only users with is_admin=true can delete orders and order_items
    - Users can still delete their own artwork files and folders
    - This prevents accidental data loss from customers
*/

-- Drop existing ALL policies for saved_files and user_folders
DROP POLICY IF EXISTS "Users can manage their own files" ON saved_files;
DROP POLICY IF EXISTS "Users can manage their own folders" ON user_folders;

-- Add specific policies for saved_files
CREATE POLICY "Users can read own files"
  ON saved_files
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own files"
  ON saved_files
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own files"
  ON saved_files
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own files"
  ON saved_files
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Add specific policies for user_folders
CREATE POLICY "Users can read own folders"
  ON user_folders
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own folders"
  ON user_folders
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own folders"
  ON user_folders
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own folders"
  ON user_folders
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Add admin-only deletion policy for orders
CREATE POLICY "Admins can delete orders"
  ON orders
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Add admin-only deletion policy for order_items
CREATE POLICY "Admins can delete order items"
  ON order_items
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );
