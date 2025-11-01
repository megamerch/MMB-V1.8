/*
  # Create order sequence for MMB-OP numbering

  1. New Functions
    - Function to generate sequential MMB-OP order numbers
    - Ensures no duplicates across all customer accounts
    - Thread-safe sequence generation

  2. Security
    - Function is accessible to authenticated users
    - Maintains data integrity for order numbering
*/

-- Create a sequence for order numbering
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

-- Create function to generate MMB-OP order numbers
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    next_num INTEGER;
    order_number TEXT;
BEGIN
    -- Get next sequence number
    SELECT nextval('order_number_seq') INTO next_num;
    
    -- Format as MMB-OP-XXXXX (5 digits with leading zeros)
    order_number := 'MMB-OP-' || LPAD(next_num::TEXT, 5, '0');
    
    RETURN order_number;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION generate_order_number() TO authenticated;