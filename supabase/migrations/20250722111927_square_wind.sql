/*
  # File Management System

  1. New Tables
    - `user_folders` - Hierarchical folder structure for organizing files
    - `saved_files` - Persistent file storage with folder organization
  
  2. Security
    - Enable RLS on both tables
    - Users can only access their own folders and files
    - Cascade deletes for data integrity
  
  3. Features
    - Hierarchical folder structure with parent/child relationships
    - File organization with folder paths
    - Thumbnail support for images
    - File metadata tracking
*/

-- Create user_folders table for hierarchical folder structure
CREATE TABLE IF NOT EXISTS user_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  path text NOT NULL,
  parent_id uuid REFERENCES user_folders(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create saved_files table for persistent file storage
CREATE TABLE IF NOT EXISTS saved_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  folder_id uuid REFERENCES user_folders(id) ON DELETE SET NULL,
  name text NOT NULL,
  original_name text NOT NULL,
  file_path text NOT NULL,
  file_url text NOT NULL,
  file_size bigint NOT NULL DEFAULT 0,
  file_type text NOT NULL DEFAULT '',
  folder_path text DEFAULT '',
  thumbnail_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE user_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_folders
DROP POLICY IF EXISTS "Users can manage their own folders" ON user_folders;
CREATE POLICY "Users can manage their own folders"
  ON user_folders
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- RLS Policies for saved_files
DROP POLICY IF EXISTS "Users can manage their own files" ON saved_files;
CREATE POLICY "Users can manage their own files"
  ON saved_files
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_user_folders_user_id ON user_folders(user_id);
CREATE INDEX IF NOT EXISTS idx_user_folders_parent_id ON user_folders(parent_id);
CREATE INDEX IF NOT EXISTS idx_user_folders_path ON user_folders(path);

CREATE INDEX IF NOT EXISTS idx_saved_files_user_id ON saved_files(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_files_folder_id ON saved_files(folder_id);
CREATE INDEX IF NOT EXISTS idx_saved_files_folder_path ON saved_files(folder_path);