/*
  # Create Profile Automatically for New Users

  1. Changes
    - Creates a trigger function to automatically create a profile when a new user signs up
    - Sets up the trigger on auth.users table
    - Ensures every user has a corresponding profile entry

  2. Security
    - Function runs with SECURITY DEFINER to bypass RLS
    - Only creates profile, doesn't grant additional permissions
    - Profile will be accessible per existing RLS policies
*/

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.email,
    NOW(),
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
