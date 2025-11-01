/*
  # Add total_meters_ordered column to profiles

  1. Changes
    - Add total_meters_ordered column to track cumulative meters ordered by user
    - Default to 0 for existing users
*/

-- Add total_meters_ordered column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'total_meters_ordered'
  ) THEN
    ALTER TABLE profiles ADD COLUMN total_meters_ordered numeric(10,2) DEFAULT 0.00;
  END IF;
END $$;
