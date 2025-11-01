/*
  # Create saved addresses table

  1. New Tables
    - `saved_addresses`
      - `id` (uuid, primary key)
      - `user_id` (uuid, foreign key to profiles)
      - `address_name` (text, user-friendly name for the address)
      - `name` (text, recipient name)
      - `company` (text, company name, optional)
      - `address_line_1` (text, street address)
      - `address_line_2` (text, optional second line)
      - `city` (text)
      - `postal_code` (text)
      - `country` (text)
      - `is_default` (boolean, default false)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)

  2. Security
    - Enable RLS on `saved_addresses` table
    - Add policy for users to manage their own addresses

  3. Indexes
    - Index on user_id for faster queries
    - Index on is_default for default address lookups
*/

CREATE TABLE IF NOT EXISTS saved_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  address_name text NOT NULL,
  name text NOT NULL,
  company text,
  address_line_1 text NOT NULL,
  address_line_2 text,
  city text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'UK',
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE saved_addresses ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can manage their own addresses"
  ON saved_addresses
  FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_saved_addresses_user_id ON saved_addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_addresses_is_default ON saved_addresses(user_id, is_default);

-- Ensure only one default address per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_saved_addresses_user_default 
  ON saved_addresses(user_id) 
  WHERE is_default = true;