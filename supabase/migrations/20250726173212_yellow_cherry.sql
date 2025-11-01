/*
  # Add total meters ordered tracking to profiles

  1. Schema Changes
    - Add `total_meters_ordered` column to `profiles` table
    - Column type: numeric(10,2) to handle decimal meters (e.g., 0.10m, 1.50m)
    - Default value: 0.00
    - Not null constraint to ensure data integrity

  2. Purpose
    - Track cumulative meters of DTF transfers ordered by each user
    - Provides engaging metric for users to see their total usage
    - Updates automatically when orders are completed via webhook

  3. Data Migration
    - Existing users will start with 0.00 meters
    - New users will default to 0.00 meters
    - Column can be updated via webhook when orders complete
*/

-- Add total_meters_ordered column to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS total_meters_ordered numeric(10,2) DEFAULT 0.00 NOT NULL;

-- Add comment to document the column purpose
COMMENT ON COLUMN profiles.total_meters_ordered IS 'Cumulative meters of DTF transfers ordered by this user';

-- Create index for potential future queries/reporting
CREATE INDEX IF NOT EXISTS idx_profiles_total_meters 
ON profiles (total_meters_ordered DESC);