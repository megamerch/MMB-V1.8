/*
  # Add Company Logo to Profiles

  1. Changes
    - Add `company_logo_url` column to `profiles` table
      - Stores the URL of the uploaded company logo image
      - Optional field (nullable)
      - Will be used in sidebar and admin order views

  2. Notes
    - Users can upload their company logo via Account Settings
    - Logo will be displayed in the sidebar and on admin order views
    - Uses Supabase Storage for logo file storage
*/

-- Add company_logo_url column to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'company_logo_url'
  ) THEN
    ALTER TABLE profiles ADD COLUMN company_logo_url text;
  END IF;
END $$;
