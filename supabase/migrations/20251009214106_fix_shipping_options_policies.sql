/*
  # Fix Shipping Options RLS Policies

  1. Changes
    - Drop conflicting SELECT policies
    - Create a single SELECT policy that allows admins to see all and users to see active ones
    
  2. Security
    - Maintains admin-only access for insert/update/delete
    - Allows all authenticated users to view active shipping options
    - Allows admins to view all shipping options (including inactive)
*/

-- Drop existing SELECT policies
DROP POLICY IF EXISTS "Anyone can view active shipping options" ON shipping_options;
DROP POLICY IF EXISTS "Admins can view all shipping options" ON shipping_options;

-- Create a unified SELECT policy
CREATE POLICY "Users can view active, admins can view all"
  ON shipping_options
  FOR SELECT
  TO authenticated
  USING (
    is_active = true 
    OR 
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );