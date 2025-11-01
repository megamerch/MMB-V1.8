/*
  # Fix saved_files RLS policies

  1. Changes
    - Drop existing broad "ALL" policy on saved_files
    - Create separate, explicit policies for SELECT, INSERT, UPDATE, DELETE
    - Each policy properly checks user_id = auth.uid()
    - Follows best practices for RLS policy granularity

  2. Security
    - Users can only access their own files
    - Each operation (read/write/delete) has explicit policy
    - More maintainable and debuggable than single ALL policy
*/

-- Drop the existing broad policy
DROP POLICY IF EXISTS "Users can manage their own files" ON saved_files;

-- Create explicit SELECT policy
CREATE POLICY "Users can view own files"
  ON saved_files
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Create explicit INSERT policy
CREATE POLICY "Users can upload own files"
  ON saved_files
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Create explicit UPDATE policy
CREATE POLICY "Users can update own files"
  ON saved_files
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Create explicit DELETE policy
CREATE POLICY "Users can delete own files"
  ON saved_files
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
