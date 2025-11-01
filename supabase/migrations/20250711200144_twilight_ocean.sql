/*
  # Fix Profiles Table Permissions

  1. Security
    - Enable RLS on profiles table
    - Add proper policies for authenticated users to access their own data
    - Remove any problematic policies that reference the users table

  This migration fixes the "permission denied for table users" error by ensuring
  proper RLS policies are in place for the profiles table.
*/

-- Enable RLS on profiles table
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies to start fresh
DROP POLICY IF EXISTS "Admin access" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON profiles;
DROP POLICY IF EXISTS "Enable update for authenticated users" ON profiles;

-- Create simple, working policies
CREATE POLICY "Enable read access for own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Enable insert for own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable update for own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create admin policy using user metadata instead of profiles table
CREATE POLICY "Enable admin access"
  ON profiles
  FOR ALL
  TO authenticated
  USING (
    (auth.jwt() ->> 'is_admin')::boolean = true
    OR auth.uid() = id
  )
  WITH CHECK (
    (auth.jwt() ->> 'is_admin')::boolean = true
    OR auth.uid() = id
  );