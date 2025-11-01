/*
  # Create artwork-files storage bucket

  1. New Storage Bucket
    - `artwork-files` bucket for storing user artwork uploads
    - Public bucket to allow file access
    - Organized by user folders: artwork/{user_id}/{filename}

  2. Security Policies
    - Allow authenticated users to upload files to their own folder
    - Allow authenticated users to read files from their own folder
    - Allow public read access for file viewing
    - Allow users to delete their own files

  3. Bucket Configuration
    - Public bucket for easy file access
    - File size limits and type restrictions handled at application level
*/

-- Create the artwork-files storage bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'artwork-files',
  'artwork-files', 
  true,
  52428800, -- 50MB limit
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'application/postscript']
) ON CONFLICT (id) DO NOTHING;

-- Policy: Allow authenticated users to upload files to their own folder
CREATE POLICY "Allow authenticated users to upload artwork files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'artwork-files' 
  AND (storage.foldername(name))[1] = 'artwork'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- Policy: Allow authenticated users to read their own files
CREATE POLICY "Allow authenticated users to read own artwork files"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'artwork-files'
  AND (storage.foldername(name))[1] = 'artwork'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- Policy: Allow public read access for file viewing (needed for thumbnails and previews)
CREATE POLICY "Allow public read access to artwork files"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'artwork-files');

-- Policy: Allow authenticated users to update their own files
CREATE POLICY "Allow authenticated users to update own artwork files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'artwork-files'
  AND (storage.foldername(name))[1] = 'artwork'
  AND (storage.foldername(name))[2] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'artwork-files'
  AND (storage.foldername(name))[1] = 'artwork'
  AND (storage.foldername(name))[2] = auth.uid()::text
);

-- Policy: Allow authenticated users to delete their own files
CREATE POLICY "Allow authenticated users to delete own artwork files"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'artwork-files'
  AND (storage.foldername(name))[1] = 'artwork'
  AND (storage.foldername(name))[2] = auth.uid()::text
);