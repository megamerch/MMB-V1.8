/*
  # Fix Admin Policies for Profiles Table

  1. Problem
    - The current admin policy checks `auth.users.raw_user_meta_data->>'is_admin'`
    - But `is_admin` is stored in the `profiles` table, not in auth metadata
    - This causes queries to hang because admins cannot access profiles

  2. Solution
    - Create a helper function that checks if a user is admin from the profiles table
    - Update policies to use this function instead of checking auth metadata
    - This avoids circular dependency issues

  3. Security
    - Function is SECURITY DEFINER to allow checking profiles table
    - Only checks the current user's own admin status
    - All existing RLS policies remain in place
*/

-- Drop existing admin policy that doesn't work
DROP POLICY IF EXISTS "Admin access" ON profiles;

-- Create a security definer function to check admin status
CREATE OR REPLACE FUNCTION is_admin_user(user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
DECLARE
  admin_status boolean;
BEGIN
  SELECT is_admin INTO admin_status
  FROM profiles
  WHERE id = user_id;

  RETURN COALESCE(admin_status, false);
END;
$$;

-- Create new admin policies using the function
CREATE POLICY "Admins can read all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (is_admin_user(auth.uid()));

CREATE POLICY "Admins can update all profiles"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (is_admin_user(auth.uid()))
  WITH CHECK (is_admin_user(auth.uid()));

CREATE POLICY "Admins can insert profiles"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (is_admin_user(auth.uid()));

CREATE POLICY "Admins can delete profiles"
  ON profiles
  FOR DELETE
  TO authenticated
  USING (is_admin_user(auth.uid()));
