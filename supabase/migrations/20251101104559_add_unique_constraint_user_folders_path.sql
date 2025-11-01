/*
  # Add unique constraint to user_folders path per user

  1. Changes
    - Add unique constraint on (user_id, path) combination
    - This prevents users from creating folders with duplicate paths
    - Each user can have their own folder structure without conflicts

  2. Security
    - Maintains existing RLS policies
    - Only affects data integrity, not access control
*/

-- Add unique constraint to prevent duplicate folder paths per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_folders_user_path 
  ON user_folders(user_id, path);
