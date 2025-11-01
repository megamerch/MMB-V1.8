import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface Subscription {
  customer_id: string;
  subscription_id: string | null;
  subscription_status: string;
  price_id: string | null;
  current_period_start: number | null;
  current_period_end: number | null;
  cancel_at_period_end: boolean;
  payment_method_brand: string | null;
  payment_method_last4: string | null;
}

export const useSubscription = () => {
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchSubscription();
    } else {
      setSubscription(null);
      setLoading(false);
      setError(null);
    }
  }, [user]);

  const fetchSubscription = async () => {
    try {
      setLoading(true);
      setError(null);

      // Check if Supabase is properly configured
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
      
      if (!supabaseUrl || !supabaseAnonKey || 
          supabaseUrl === 'your_supabase_url' || 
          supabaseAnonKey === 'your_supabase_anon_key') {
        console.warn('Supabase not configured, skipping subscription fetch');
        setSubscription(null);
        return;
      }
      
      console.log('Fetching subscription data...');
      const { data, error: fetchError } = await supabase
        .from('stripe_user_subscriptions')
        .select('*')
        .maybeSingle();

      if (fetchError) {
        console.error('Subscription fetch error:', fetchError);
        throw fetchError;
      }

      console.log('Subscription data:', data);
      setSubscription(data);
    } catch (err: any) {
      // Handle network errors gracefully
      if (err.name === 'TypeError' && err.message === 'Failed to fetch') {
        console.warn('Network error fetching subscription, likely due to Supabase configuration');
        setError(null); // Don't show error to user for configuration issues
      } else {
        setError(err.message || 'Failed to fetch subscription');
        console.error('Subscription fetch error:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshSubscription = () => {
    if (user) {
      fetchSubscription();
    }
  };

  return {
    subscription,
    loading,
    error,
    refreshSubscription,
  };
};