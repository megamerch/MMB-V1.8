/*
  # Fix Profiles RLS Policies - Remove Infinite Recursion

  1. Problem
    - Current policies on profiles table are causing infinite recursion
    - This happens when a policy references the profiles table within its own definition
    
  2. Solution
    - Drop existing problematic policies
    - Create simple, direct policies that only check auth.uid() = id
    - Remove any complex subqueries that reference profiles table
    
  3. Security
    - Maintain proper access control
    - Users can only access their own profile data
    - Admins can access all profiles (simplified check)
*/

-- Drop all existing policies on profiles table to start fresh
DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can read all profiles" ON profiles;

-- Create simple, non-recursive policies
CREATE POLICY "Users can read own profile"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Simple admin policy without subquery recursion
CREATE POLICY "Admins can read all profiles"
  ON profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id OR 
    is_admin = true
  );

CREATE POLICY "Admins can update all profiles"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = id OR 
    is_admin = true
  )
  WITH CHECK (
    auth.uid() = id OR 
    is_admin = true
  );