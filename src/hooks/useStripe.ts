import { useState } from 'react';
import { supabase } from '../lib/supabase';

interface LineItem {
  name: string;
  amount: number; // in major currency units (e.g., pounds, not pence)
  quantity: number;
}

interface CheckoutOptions {
  lineItems: LineItem[];
  mode: 'payment' | 'subscription';
  successUrl?: string;
  cancelUrl?: string;
  metadata?: {
    orderId?: string;
    orderNumber?: string;
    customerName?: string;
    companyName?: string;
  };
}

export const useStripe = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createCheckoutSession = async (options: CheckoutOptions) => {
    setLoading(true);
    setError(null);
    
    console.log('Creating checkout session...');

    try {
      // Enhanced authentication check
      console.log('Checking authentication...');
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session?.access_token) {
        console.error('No authentication token found');
        throw new Error('No authentication token found');
      }
      
      console.log('Authentication successful');

      // Validate options
      if (!options || !options.lineItems || !Array.isArray(options.lineItems)) {
        console.error('Invalid checkout options');
        throw new Error('Invalid checkout options: lineItems is required and must be an array');
      }

      if (options.lineItems.length === 0) {
        console.error('No line items provided');
        throw new Error('At least one line item is required');
      }

      // Validate each line item
      for (const item of options.lineItems) {
        if (!item.name || typeof item.name !== 'string') {
          console.error('Invalid line item name:', item);
          throw new Error('Each line item must have a name (string)');
        }
        if (typeof item.amount !== 'number' || item.amount <= 0) {
          console.error('Invalid line item amount:', item);
          throw new Error('Each line item must have a positive amount (number)');
        }
        if (typeof item.quantity !== 'number' || item.quantity <= 0) {
          console.error('Invalid line item quantity:', item);
          throw new Error('Each line item must have a positive quantity (number)');
        }
      }
      
      console.log('Line items validation passed');

      const baseUrl = window.location.origin;
      const successUrl = options.successUrl || `${baseUrl}/success`;
      const cancelUrl = options.cancelUrl || `${baseUrl}/cancel`;
      
      // Check environment variables before making request
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const stripeKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
      
      if (!supabaseUrl || supabaseUrl === 'your_supabase_url') {
        console.error('Supabase URL not configured');
        throw new Error('Supabase URL not configured');
      }

      const requestBody = {
        line_items: options.lineItems,
        mode: options.mode,
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata: options.metadata,
      };
      
      console.log('Sending request to Stripe checkout...');

      const response = await fetch(`${supabaseUrl}/functions/v1/stripe-checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(requestBody),
      });

      console.log('💳 [STRIPE] Checkout response received:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      });
      if (!response.ok) {
        const responseText = await response.text();
        console.error('Stripe response error:', { status: response.status, body: responseText });
        console.error('Response headers:', Object.fromEntries(response.headers.entries()));
        
        let errorData;
        try {
          errorData = JSON.parse(responseText);
        } catch {
          errorData = { error: `HTTP ${response.status}: ${response.statusText}`, rawBody: responseText };
        }
        
        console.error('Parsed error data:', errorData);
        
        // Enhanced error messages
        let errorMessage = errorData.error || 'Failed to create checkout session';
        
        // More specific error handling based on response content
        if (response.status === 500) {
          // Parse the actual error details from the edge function
          if (errorData.details) {
            console.error('❌ [PAYMENT] Edge function error details:', errorData.details);
            
            if (errorData.details.includes('Expired API Key') || errorData.error.includes('Expired API Key')) {
              errorMessage = 'Stripe API key has expired. Please contact support to renew the payment service configuration.';
            } else if (errorData.details.includes('Invalid Stripe API key') || errorData.error.includes('authentication_error')) {
              errorMessage = 'Stripe API key is invalid. Please contact support to fix the payment service configuration.';
            } else if (errorData.details.includes('No such customer')) {
              errorMessage = 'Customer account not found in Stripe. The system will attempt to recreate your customer account. Please try again.';
            } else if (errorData.details.includes('Invalid API key') || errorData.details.includes('authentication')) {
              errorMessage = 'Stripe API configuration error. Please contact support - the payment service needs to be reconfigured.';
            } else if (errorData.details.includes('line_items') || errorData.details.includes('amount')) {
              errorMessage = 'Invalid order data detected. Please refresh the page and try creating the order again.';
            } else if (errorData.details.includes('customer')) {
              errorMessage = 'Customer account synchronization issue. The system will attempt to fix this automatically. Please try again.';
            } else {
              errorMessage = `Payment service error: ${errorData.details}`;
            }
          } else if (errorData.error && errorData.error.includes('Expired API Key')) {
            errorMessage = 'Stripe API key has expired. Please contact support to renew the payment service configuration.';
          } else {
            errorMessage = `Payment service error: ${errorData.error || 'Unknown server error'}`;
          }
        } else if (response.status === 404) {
          errorMessage = 'Payment service not found. The Stripe checkout function may not be deployed.';
        } else if (response.status === 401) {
          errorMessage = 'Authentication failed. Please sign out and back in.';
        } else if (response.status === 403) {
          errorMessage = 'Access denied. Please check your permissions.';
        } else if (response.status >= 500) {
          errorMessage = `Server error (${response.status}): ${errorData.error || responseText.substring(0, 100)}`;
        }
        
        console.error('Payment error:', errorMessage);
        throw new Error(errorMessage);
      }

      const responseData = await response.json();
      console.log('💳 [STRIPE] Checkout response data:', responseData);
      
      const { url } = responseData;
      
      if (url) {
        console.log('✅ [STRIPE] Redirecting to Stripe checkout URL:', url);
        window.location.href = url;
      } else {
        console.error('❌ [STRIPE] No checkout URL received in response:', responseData);
        throw new Error('No checkout URL received');
      }
    } catch (err: any) {
      console.error('Checkout error:', err);
      
      // Enhanced error handling
      let userError = err.message || 'An error occurred during checkout';
      
      // Handle specific error patterns
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        userError = 'Network error. Please check your internet connection and try again.';
      } else if (err.message.includes('Failed to fetch')) {
        userError = 'Network connection failed. Please check your internet connection and try again.';
      } else if (err.message.includes('CORS')) {
        userError = 'Cross-origin request blocked. Please contact support.';
      } else if (err.message.includes('HTTP 500')) {
        userError = 'Payment service error. This is usually a temporary issue - please try again in a few minutes.';
      } else if (err.message.includes('customer')) {
        userError = 'Customer account issue. Please try signing out and back in, then try again.';
      } else if (err.message.includes('Invalid or expired token')) {
        userError = 'Session expired. Please sign out and back in, then try again.';
      } else if (err.message.includes('Failed to create checkout session')) {
        userError = 'Unable to create payment session. Please check your order details and try again.';
      }
      
      setError(userError);
    } finally {
      setLoading(false);
    }
  };

  return {
    createCheckoutSession,
    loading,
    error,
  };
};