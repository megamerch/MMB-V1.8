/*
  # Create Order Number Sequence

  1. New Functions
    - `generate_order_number()` - Generates sequential order numbers with MMB-OP- prefix
    - Uses atomic sequence to ensure unique numbers across all clients

  2. Security
    - Function is accessible to authenticated users
    - Ensures thread-safe order number generation

  3. Order Number Format
    - Prefix: MMB-OP-
    - Sequential 4-digit number starting from 0001
    - Example: MMB-OP-0001, MMB-OP-0002, etc.
*/

-- Create a sequence for order numbers
CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

-- Create function to generate order numbers
CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    next_number INTEGER;
    order_number TEXT;
BEGIN
    -- Get next sequence value
    SELECT nextval('order_number_seq') INTO next_number;
    
    -- Format as MMB-OP-XXXX
    order_number := 'MMB-OP-' || LPAD(next_number::TEXT, 4, '0');
    
    RETURN order_number;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION generate_order_number() TO authenticated;