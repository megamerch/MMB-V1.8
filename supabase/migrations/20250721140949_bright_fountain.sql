/*
  # File Management System

  1. New Tables
    - `user_folders`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `name` (text)
      - `path` (text, full folder path)
      - `parent_id` (uuid, self-referencing foreign key)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
    
    - `saved_files`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `folder_id` (uuid, foreign key to user_folders)
      - `name` (text, display name)
      - `original_name` (text, original file name)
      - `file_path` (text, storage path)
      - `file_url` (text, public URL)
      - `file_size` (bigint)
      - `file_type` (text)
      - `folder_path` (text, for easy querying)
      - `thumbnail_url` (text, optional)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on both tables
    - Add policies for users to manage their own folders and files
*/

-- Create user_folders table
CREATE TABLE IF NOT EXISTS user_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  path text NOT NULL,
  parent_id uuid REFERENCES user_folders(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create saved_files table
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

-- Create policies for user_folders
CREATE POLICY "Users can manage their own folders"
  ON user_folders
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Create policies for saved_files
CREATE POLICY "Users can manage their own files"
  ON saved_files
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_user_folders_user_id ON user_folders(user_id);
CREATE INDEX IF NOT EXISTS idx_user_folders_parent_id ON user_folders(parent_id);
CREATE INDEX IF NOT EXISTS idx_user_folders_path ON user_folders(path);

CREATE INDEX IF NOT EXISTS idx_saved_files_user_id ON saved_files(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_files_folder_id ON saved_files(folder_id);
CREATE INDEX IF NOT EXISTS idx_saved_files_folder_path ON saved_files(folder_path);

-- Create storage buckets if they don't exist
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('user-files', 'user-files', true),
  ('order-files', 'order-files', true)
ON CONFLICT (id) DO NOTHING;

-- Create storage policies
CREATE POLICY "Users can upload their own files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'user-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view their own files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'user-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'user-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload order files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'order-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can view order files"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (bucket_id = 'order-files' AND auth.uid()::text = (storage.foldername(name))[1]);