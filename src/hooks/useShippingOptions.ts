import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface ShippingOption {
  id: string;
  name: string;
  code: string;
  price: number;
  description: string | null;
  is_active: boolean;
  sort_order: number;
}

export function useShippingOptions() {
  const [shippingOptions, setShippingOptions] = useState<ShippingOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchShippingOptions();
  }, []);

  const fetchShippingOptions = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('shipping_options')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true });

      if (fetchError) throw fetchError;

      setShippingOptions(data || []);
    } catch (err: any) {
      console.error('Error fetching shipping options:', err);
      setError(err.message || 'Failed to load shipping options');
      setShippingOptions([
        { id: '1', name: 'DPD Next Day', code: 'dpd-next-day', price: 7.39, description: null, is_active: true, sort_order: 1 },
        { id: '2', name: 'DPD Pre-12', code: 'dpd-pre12', price: 11.25, description: null, is_active: true, sort_order: 2 },
        { id: '3', name: 'DPD Saturday', code: 'dpd-saturday', price: 13.95, description: null, is_active: true, sort_order: 3 },
        { id: '4', name: 'Collect in Person', code: 'collect-in-person', price: 0, description: null, is_active: true, sort_order: 4 },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getShippingCost = (code: string): number => {
    const option = shippingOptions.find(opt => opt.code === code);
    return option?.price || 0;
  };

  const getShippingOption = (code: string): ShippingOption | undefined => {
    return shippingOptions.find(opt => opt.code === code);
  };

  return {
    shippingOptions,
    loading,
    error,
    getShippingCost,
    getShippingOption,
    refetch: fetchShippingOptions,
  };
}
