/*
  # Create Storage Bucket and Policies for Artwork Files

  1. Storage Setup
    - Create `artwork-files` bucket for file uploads
    - Enable public access for file viewing
    - Set up proper file type restrictions

  2. Security Policies
    - Users can upload files to their own folder
    - Users can view their own files
    - Users can delete their own files
    - Proper folder-based isolation using user ID

  3. File Management
    - Support for PNG, PDF, EPS files
    - Organized by user ID folders
    - Public read access for order processing
*/

-- Create the artwork-files bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'artwork-files',
  'artwork-files',
  true,
  52428800, -- 50MB limit
  ARRAY['image/png', 'application/pdf', 'application/postscript']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 52428800,
  allowed_mime_types = ARRAY['image/png', 'application/pdf', 'application/postscript'];

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view their own artwork files" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload artwork files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own artwork files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own artwork files" ON storage.objects;
DROP POLICY IF EXISTS "Public can view artwork files" ON storage.objects;

-- Allow authenticated users to upload files to their own folder
CREATE POLICY "Users can upload artwork files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'artwork-files' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to view their own files
CREATE POLICY "Users can view their own artwork files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'artwork-files' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow public access to view files (needed for order processing)
CREATE POLICY "Public can view artwork files"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'artwork-files');

-- Allow users to update their own files
CREATE POLICY "Users can update their own artwork files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'artwork-files' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

-- Allow users to delete their own files
CREATE POLICY "Users can delete their own artwork files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'artwork-files' AND
  auth.uid()::text = (storage.foldername(name))[1]
);