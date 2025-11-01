/*
  # Fix Storage Policy Conflict

  This migration resolves the "policy already exists" error by safely dropping and recreating
  the storage policies for artwork files.

  ## Changes Made
  1. Drop existing policies if they exist to prevent conflicts
  2. Recreate all necessary storage policies for the artwork-files bucket
  3. Ensure proper RLS permissions for file operations

  ## Storage Policies
  - Users can view their own artwork files
  - Users can insert their own artwork files  
  - Users can update their own artwork files
  - Users can delete their own artwork files
*/

-- Drop existing policies if they exist to prevent conflicts
DROP POLICY IF EXISTS "Users can view their own artwork files" ON storage.objects;
DROP POLICY IF EXISTS "Users can insert their own artwork files" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own artwork files" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own artwork files" ON storage.objects;

-- Create storage policies for artwork-files bucket
CREATE POLICY "Users can view their own artwork files"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'artwork-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can insert their own artwork files"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'artwork-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own artwork files"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'artwork-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own artwork files"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'artwork-files' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Ensure the artwork-files bucket exists
INSERT INTO storage.buckets (id, name, public)
VALUES ('artwork-files', 'artwork-files', false)
ON CONFLICT (id) DO NOTHING;