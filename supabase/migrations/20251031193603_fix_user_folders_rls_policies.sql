/*
  # Fix user_folders RLS policies

  1. Changes
    - Drop existing broad "ALL" policy on user_folders
    - Create separate, explicit policies for SELECT, INSERT, UPDATE, DELETE
    - Each policy properly checks user_id = auth.uid()
    - Follows best practices for RLS policy granularity

  2. Security
    - Users can only access their own folders
    - Each operation (read/write/delete) has explicit policy
    - More maintainable and debuggable than single ALL policy
*/

-- Drop the existing broad policy
DROP POLICY IF EXISTS "Users can manage their own folders" ON user_folders;

-- Create explicit SELECT policy
CREATE POLICY "Users can view own folders"
  ON user_folders
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Create explicit INSERT policy
CREATE POLICY "Users can create own folders"
  ON user_folders
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Create explicit UPDATE policy
CREATE POLICY "Users can update own folders"
  ON user_folders
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Create explicit DELETE policy
CREATE POLICY "Users can delete own folders"
  ON user_folders
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
