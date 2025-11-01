/*
  # Fix User Folders RLS Policies
  
  1. Changes
    - Drop existing RLS policies for user_folders table
    - Recreate policies with proper permissions
    - Ensure authenticated users can create folders with any valid name (including spaces)
    
  2. Security
    - Users can only create/read/update/delete their own folders
    - Policies check auth.uid() matches user_id
    - All operations require authentication
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Users can read own folders" ON user_folders;
DROP POLICY IF EXISTS "Users can insert own folders" ON user_folders;
DROP POLICY IF EXISTS "Users can update own folders" ON user_folders;
DROP POLICY IF EXISTS "Users can delete own folders" ON user_folders;

-- Recreate policies with explicit permissions

-- SELECT policy
CREATE POLICY "Users can read own folders"
  ON user_folders FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- INSERT policy
CREATE POLICY "Users can insert own folders"
  ON user_folders FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- UPDATE policy
CREATE POLICY "Users can update own folders"
  ON user_folders FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- DELETE policy
CREATE POLICY "Users can delete own folders"
  ON user_folders FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Ensure RLS is enabled
ALTER TABLE user_folders ENABLE ROW LEVEL SECURITY;
