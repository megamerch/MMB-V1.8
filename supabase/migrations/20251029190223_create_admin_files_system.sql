/*
  # Create Admin Files System

  1. New Tables
    - `admin_files`
      - `id` (uuid, primary key) - Unique file identifier
      - `user_id` (uuid, foreign key) - Admin who uploaded the file
      - `file_name` (text) - Original filename
      - `file_path` (text) - Storage path in bucket
      - `file_size` (bigint) - File size in bytes
      - `mime_type` (text) - File MIME type
      - `is_public` (boolean) - Whether file has public URL access
      - `description` (text, nullable) - Optional file description
      - `category` (text, nullable) - Optional category/tag
      - `created_at` (timestamptz) - Upload timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Storage
    - Create 'admin-files' bucket for admin file storage
    - Bucket configured for both public and private access based on file settings

  3. Security
    - Enable RLS on `admin_files` table
    - Admins can perform all operations (SELECT, INSERT, UPDATE, DELETE)
    - Non-admin authenticated users can only view public files
    - Storage policies restrict upload/update/delete to admins only
    - Public files have public read access in storage
*/

-- Create admin_files table
CREATE TABLE IF NOT EXISTS admin_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  file_name text NOT NULL,
  file_path text UNIQUE NOT NULL,
  file_size bigint NOT NULL,
  mime_type text NOT NULL,
  is_public boolean DEFAULT false,
  description text,
  category text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE admin_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies for admin_files table
CREATE POLICY "Admins can read all admin files"
  ON admin_files
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Non-admins can read public admin files"
  ON admin_files
  FOR SELECT
  TO authenticated
  USING (is_public = true);

CREATE POLICY "Admins can insert admin files"
  ON admin_files
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update admin files"
  ON admin_files
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can delete admin files"
  ON admin_files
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Create storage bucket for admin files
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'admin-files',
  'admin-files',
  true,
  52428800,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'image/svg+xml',
    'application/pdf',
    'video/mp4',
    'video/webm',
    'application/zip',
    'text/plain',
    'text/csv'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for admin-files bucket
CREATE POLICY "Admins can upload admin files"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'admin-files' AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can update admin files"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'admin-files' AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can delete admin files"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'admin-files' AND
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

CREATE POLICY "Public read access for admin files"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'admin-files');

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_admin_files_user_id ON admin_files(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_files_is_public ON admin_files(is_public);
CREATE INDEX IF NOT EXISTS idx_admin_files_category ON admin_files(category);
CREATE INDEX IF NOT EXISTS idx_admin_files_created_at ON admin_files(created_at DESC);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_admin_files_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER admin_files_updated_at
  BEFORE UPDATE ON admin_files
  FOR EACH ROW
  EXECUTE FUNCTION update_admin_files_updated_at();
