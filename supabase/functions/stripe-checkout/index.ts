import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY')!;
const stripe = new Stripe(stripeSecret, {
  appInfo: {
    name: 'Bolt Integration',
    version: '1.0.0',
  },
});

// Helper function to create responses with CORS headers
function corsResponse(body: string | object | null, status = 200) {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': '*',
  };

  // For 204 No Content, don't include Content-Type or body
  if (status === 204) {
    return new Response(null, { status, headers });
  }

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...headers,
      'Content-Type': 'application/json',
    },
  });
}

Deno.serve(async (req) => {
  try {
    console.log(`🔄 [STRIPE CHECKOUT] ${req.method} request received`);
    console.log(`🔄 [STRIPE CHECKOUT] Request URL: ${req.url}`);
    console.log(`🔄 [STRIPE CHECKOUT] Request headers:`, Object.fromEntries(req.headers.entries()));
    
    if (req.method === 'OPTIONS') {
      return corsResponse({}, 204);
    }

    if (req.method === 'GET') {
      return corsResponse({ message: 'Stripe checkout service is running', timestamp: new Date().toISOString() });
    }

    if (req.method !== 'POST') {
      console.error('❌ [STRIPE CHECKOUT] Invalid method:', req.method);
      return corsResponse({ error: 'Method not allowed' }, 405);
    }

    // Check environment variables first
    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    
    console.log('🔍 [STRIPE CHECKOUT] Environment check:', {
      hasStripeSecret: !!stripeSecret,
      stripeSecretPrefix: stripeSecret?.substring(0, 7) || 'missing',
      hasSupabaseUrl: !!supabaseUrl,
      hasSupabaseServiceKey: !!supabaseServiceKey,
    });
    
    if (!stripeSecret) {
      console.error('❌ [STRIPE CHECKOUT] STRIPE_SECRET_KEY not found in environment');
      return corsResponse({ error: 'Stripe secret key not configured' }, 500);
    }
    
    if (!stripeSecret.startsWith('sk_')) {
      console.error('❌ [STRIPE CHECKOUT] Invalid Stripe secret key format:', stripeSecret.substring(0, 7));
      return corsResponse({ error: 'Invalid Stripe secret key format' }, 500);
    }

    // Test Stripe key validity by making a simple API call
    try {
      console.log('🔍 [STRIPE CHECKOUT] Testing Stripe API key validity...');
      await stripe.customers.list({ limit: 1 });
      console.log('✅ [STRIPE CHECKOUT] Stripe API key is valid');
    } catch (stripeTestError: any) {
      console.error('❌ [STRIPE CHECKOUT] Stripe API key test failed:', stripeTestError);
      
      if (stripeTestError.type === 'invalid_request_error' && 
          stripeTestError.message?.includes('Expired API Key')) {
        return corsResponse({ 
          error: 'Stripe API key has expired. Please update your Stripe secret key in Supabase environment variables.',
          details: 'The Stripe secret key needs to be renewed in your Supabase project settings.'
        }, 500);
      } else if (stripeTestError.type === 'authentication_error') {
        return corsResponse({ 
          error: 'Invalid Stripe API key. Please check your Stripe secret key configuration.',
          details: stripeTestError.message
        }, 500);
      } else {
        return corsResponse({ 
          error: 'Stripe API connection failed. Please check your Stripe configuration.',
          details: stripeTestError.message
        }, 500);
      }
    }

    let requestBody;
    try {
      requestBody = await req.json();
      console.log('📋 [STRIPE CHECKOUT] Request body keys:', Object.keys(requestBody));
      console.log('📋 [STRIPE CHECKOUT] Line items count:', requestBody.line_items?.length || 0);
      console.log('📋 [STRIPE CHECKOUT] Mode:', requestBody.mode);
      console.log('📋 [STRIPE CHECKOUT] Metadata:', requestBody.metadata);
      console.log('📋 [STRIPE CHECKOUT] Success URL:', requestBody.success_url);
      console.log('📋 [STRIPE CHECKOUT] Cancel URL:', requestBody.cancel_url);
    } catch (parseError) {
      console.error('❌ [STRIPE CHECKOUT] Failed to parse request body:', parseError);
      return corsResponse({ error: 'Invalid JSON in request body' }, 400);
    }
    
    const { line_items, success_url, cancel_url, mode, metadata } = requestBody;

    const error = validateParameters(
      { line_items, success_url, cancel_url, mode },
      {
        cancel_url: 'string',
        success_url: 'string',
        mode: { values: ['payment', 'subscription'] },
      },
    );

    // Validate line_items array
    if (!Array.isArray(line_items) || line_items.length === 0) {
      console.error('❌ [STRIPE CHECKOUT] Invalid line_items:', line_items);
      return corsResponse({ error: 'line_items must be a non-empty array' }, 400);
    }

    // Validate each line item
    for (const item of line_items) {
      if (!item.name || typeof item.name !== 'string') {
        console.error('❌ [STRIPE CHECKOUT] Invalid line item name:', item);
        return corsResponse({ error: 'Each line item must have a name (string)' }, 400);
      }
      if (typeof item.amount !== 'number' || item.amount <= 0) {
        console.error('❌ [STRIPE CHECKOUT] Invalid line item amount:', item);
        return corsResponse({ error: 'Each line item must have a positive amount (number)' }, 400);
      }
      if (typeof item.quantity !== 'number' || item.quantity <= 0) {
        console.error('❌ [STRIPE CHECKOUT] Invalid line item quantity:', item);
        return corsResponse({ error: 'Each line item must have a positive quantity (number)' }, 400);
      }
    }

    if (error) {
      console.error('❌ [STRIPE CHECKOUT] Parameter validation failed:', error);
      return corsResponse({ error }, 400);
    }

    const authHeader = req.headers.get('Authorization')!;
    if (!authHeader) {
      console.error('❌ [STRIPE CHECKOUT] Missing authorization header');
      return corsResponse({ error: 'Missing authorization header' }, 401);
    }
    
    const token = authHeader.replace('Bearer ', '');
    const {
      data: { user },
      error: getUserError,
    } = await supabase.auth.getUser(token);

    if (getUserError) {
      console.error('❌ [STRIPE CHECKOUT] Failed to authenticate user:', getUserError);
      return corsResponse({ error: 'Failed to authenticate user' }, 401);
    }

    if (!user) {
      console.error('❌ [STRIPE CHECKOUT] User not found');
      return corsResponse({ error: 'User not found' }, 404);
    }

    console.log('✅ [STRIPE CHECKOUT] User authenticated:', user.id);
    const { data: customer, error: getCustomerError } = await supabase
      .from('stripe_customers')
      .select('customer_id')
      .eq('user_id', user.id)
      .is('deleted_at', null)
      .maybeSingle();

    if (getCustomerError) {
      console.error('❌ [STRIPE CHECKOUT] Failed to fetch customer from database:', getCustomerError);

      return corsResponse({ error: 'Failed to fetch customer information' }, 500);
    }

    console.log('📋 [STRIPE CHECKOUT] Customer lookup result:', customer);

    let customerId;

    /**
     * In case we don't have a mapping yet, the customer does not exist and we need to create one.
     */
    if (!customer || !customer.customer_id) {
      console.log(`🆕 [STRIPE CHECKOUT] Creating new Stripe customer for user ${user.id}`);
      
      try {
        // First check if customer already exists in Stripe by email
        console.log(`🔍 [STRIPE CHECKOUT] Checking for existing Stripe customer with email: ${user.email}`);
        const existingCustomers = await stripe.customers.list({
          email: user.email,
          limit: 1
        });

        if (existingCustomers.data.length > 0) {
          const existingCustomer = existingCustomers.data[0];
          console.log(`✅ [STRIPE CHECKOUT] Found existing Stripe customer ${existingCustomer.id} for email ${user.email}`);
          
          // Update our database with the existing customer
          await supabase.from('stripe_customers').delete().eq('user_id', user.id);
          const { error: updateError } = await supabase.from('stripe_customers').insert({
            user_id: user.id,
            customer_id: existingCustomer.id,
          });
          
          if (updateError) {
            console.error('❌ [STRIPE CHECKOUT] Failed to update customer mapping:', updateError);
            return corsResponse({ error: 'Failed to update customer mapping' }, 500);
          }
          
          customerId = existingCustomer.id;
          console.log(`✅ [STRIPE CHECKOUT] Successfully mapped existing customer ${customerId} to user ${user.id}`);
        } else {
          // Create new customer if none exists
          console.log(`🆕 [STRIPE CHECKOUT] Creating new Stripe customer for ${user.email}`);
        const newCustomer = await stripe.customers.create({
          email: user.email,
          metadata: {
            userId: user.id,
          },
        });

        console.log(`✅ [STRIPE CHECKOUT] Created new Stripe customer ${newCustomer.id} for user ${user.id}`);

        // Delete any existing customer records for this user first
        await supabase.from('stripe_customers').delete().eq('user_id', user.id);
        
        const { error: createCustomerError } = await supabase.from('stripe_customers').insert({
          user_id: user.id,
          customer_id: newCustomer.id,
        });

        if (createCustomerError) {
          console.error('❌ [STRIPE CHECKOUT] Failed to save customer to database:', createCustomerError);

          // Try to clean up both the Stripe customer and subscription record
          try {
            await stripe.customers.del(newCustomer.id);
            await supabase.from('stripe_subscriptions').delete().eq('customer_id', newCustomer.id);
          } catch (deleteError) {
            console.error('❌ [STRIPE CHECKOUT] Failed to clean up after error:', deleteError);
          }

          return corsResponse({ error: 'Failed to create customer mapping' }, 500);
        }

        if (mode === 'subscription') {
          const { error: createSubscriptionError } = await supabase.from('stripe_subscriptions').insert({
            customer_id: newCustomer.id,
            status: 'not_started',
          });

          if (createSubscriptionError) {
            console.error('❌ [STRIPE CHECKOUT] Failed to save subscription to database:', createSubscriptionError);

            // Try to clean up the Stripe customer since we couldn't create the subscription
            try {
              await stripe.customers.del(newCustomer.id);
            } catch (deleteError) {
              console.error('❌ [STRIPE CHECKOUT] Failed to delete customer after subscription error:', deleteError);
            }

            return corsResponse({ error: 'Unable to save the subscription in the database' }, 500);
          }
        }

        customerId = newCustomer.id;
        console.log(`✅ [STRIPE CHECKOUT] Successfully set up new customer ${customerId}`);
        }
        
      } catch (stripeError: any) {
        console.error('❌ [STRIPE CHECKOUT] Failed to create Stripe customer:', stripeError);
        
        return corsResponse({ 
          error: 'Failed to create or find customer in Stripe',
          details: stripeError.message 
        }, 500);
      }

    } else {
      customerId = customer.customer_id;
      console.log(`✅ [STRIPE CHECKOUT] Using existing customer ${customerId}`);
      
      // Verify the customer still exists in Stripe
      try {
        await stripe.customers.retrieve(customerId);
        console.log(`✅ [STRIPE CHECKOUT] Verified existing customer ${customerId} in Stripe`);
      } catch (customerError: any) {
        console.error(`❌ [STRIPE CHECKOUT] Customer ${customerId} not found in Stripe:`, customerError);
        
        // Customer doesn't exist in Stripe, try to find existing or create new one
        try {
          console.log(`🔍 [STRIPE CHECKOUT] Searching for existing customer with email: ${user.email}`);
          const existingCustomers = await stripe.customers.list({
            email: user.email,
            limit: 1
          });
          
          if (existingCustomers.data.length > 0) {
            const existingCustomer = existingCustomers.data[0];
            console.log(`✅ [STRIPE CHECKOUT] Found existing customer ${existingCustomer.id} in Stripe`);
            
            // Update our database with the existing customer ID
            const { error: updateError } = await supabase
              .from('stripe_customers')
              .update({ customer_id: existingCustomer.id })
              .eq('user_id', user.id);
              
            if (updateError) {
              console.error('❌ [STRIPE CHECKOUT] Failed to update customer ID:', updateError);
              return corsResponse({ error: 'Failed to update customer information' }, 500);
            }
            
            customerId = existingCustomer.id;
            console.log(`✅ [STRIPE CHECKOUT] Updated database with existing customer ${customerId}`);
          } else {
            // Create completely new customer
            console.log(`🆕 [STRIPE CHECKOUT] Creating new customer for ${user.email}`);
          const newCustomer = await stripe.customers.create({
            email: user.email,
            metadata: {
              userId: user.id,
            },
          });
          
          // Update our database with the new customer ID
          const { error: updateError } = await supabase
            .from('stripe_customers')
            .update({ customer_id: newCustomer.id })
            .eq('user_id', user.id);
            
          if (updateError) {
            console.error('❌ [STRIPE CHECKOUT] Failed to update customer ID:', updateError);
            return corsResponse({ error: 'Failed to update customer information' }, 500);
          }
          
          customerId = newCustomer.id;
          console.log(`✅ [STRIPE CHECKOUT] Created replacement customer ${customerId} for user ${user.id}`);
          }
          
        } catch (createError) {
          console.error('❌ [STRIPE CHECKOUT] Failed to resolve customer issue:', createError);
          return corsResponse({ 
            error: 'Failed to resolve customer account issue',
            details: createError.message 
          }, 500);
        }
      }

      if (mode === 'subscription') {
        // Verify subscription exists for existing customer
        const { data: subscription, error: getSubscriptionError } = await supabase
          .from('stripe_subscriptions')
          .select('status')
          .eq('customer_id', customerId)
          .maybeSingle();

        if (getSubscriptionError) {
          console.error('❌ [STRIPE CHECKOUT] Failed to fetch subscription from database:', getSubscriptionError);
          return corsResponse({ error: 'Failed to fetch subscription information' }, 500);
        }

        if (!subscription) {
          // Create subscription record for existing customer if missing
          const { error: createSubscriptionError } = await supabase.from('stripe_subscriptions').insert({
            customer_id: customerId,
            status: 'not_started',
          });

          if (createSubscriptionError) {
            console.error('❌ [STRIPE CHECKOUT] Failed to create subscription record:', createSubscriptionError);
            return corsResponse({ error: 'Unable to save the subscription in the database' }, 500);
          }
        }
      }
    }

    console.log('💰 [STRIPE CHECKOUT] Processing line items:', line_items.length, 'items');

    // Convert line items to Stripe format
    const stripeLineItems = line_items.map((item: any) => ({
      price_data: {
        currency: 'gbp',
        product_data: {
          name: item.name,
        },
        unit_amount: Math.round(item.amount * 100), // Convert to pence
      },
      quantity: item.quantity,
    }));

    console.log('💳 [STRIPE CHECKOUT] Stripe line items:', JSON.stringify(stripeLineItems, null, 2));
    console.log('🎯 [STRIPE CHECKOUT] Creating checkout session for customer:', customerId);
    // create Checkout Session
    let session;
    try {
      console.log('💳 [STRIPE CHECKOUT] Stripe session parameters:', {
        customer: customerId,
        mode,
        lineItemsCount: stripeLineItems.length,
        hasMetadata: !!metadata
      });
      
      console.log('💳 [STRIPE CHECKOUT] Creating session with parameters:', {
        customer: customerId,
        payment_method_types: ['card'],
        line_items: stripeLineItems,
        mode,
        success_url,
        cancel_url,
        metadata: metadata || {}
      });
      
      session = await stripe.checkout.sessions.create({
        customer: customerId,
        payment_method_types: ['card'],
        line_items: stripeLineItems,
        mode,
        success_url,
        cancel_url,
        metadata: metadata || {},
      });
      
      console.log(`✅ [STRIPE CHECKOUT] Created checkout session ${session.id} for customer ${customerId}`);
      console.log(`✅ [STRIPE CHECKOUT] Session URL: ${session.url}`);
    } catch (stripeSessionError: any) {
      console.error('❌ [STRIPE CHECKOUT] Failed to create Stripe session:', stripeSessionError);
      console.error('Stripe error details:', {
        type: stripeSessionError.type,
        code: stripeSessionError.code,
        message: stripeSessionError.message,
        param: stripeSessionError.param,
        requestId: stripeSessionError.requestId,
        statusCode: stripeSessionError.statusCode
      });
      
      // Return more specific error based on Stripe error type
      let errorMessage = 'Failed to create checkout session';
      if (stripeSessionError.type === 'invalid_request_error') {
        if (stripeSessionError.code === 'resource_missing') {
          errorMessage = `Customer not found in Stripe: ${stripeSessionError.message}`;
        } else if (stripeSessionError.param) {
          errorMessage = `Invalid parameter '${stripeSessionError.param}': ${stripeSessionError.message}`;
        } else {
          errorMessage = `Invalid request: ${stripeSessionError.message}`;
        }
      } else if (stripeSessionError.code === 'resource_missing') {
        errorMessage = 'Customer or product not found in Stripe';
      } else if (stripeSessionError.code === 'parameter_invalid_empty') {
        errorMessage = 'Missing required payment information';
      } else if (stripeSessionError.type === 'api_error') {
        errorMessage = `Stripe API error: ${stripeSessionError.message}`;
      } else if (stripeSessionError.type === 'authentication_error') {
        errorMessage = 'Stripe authentication failed - check your secret key';
      }
      
      return corsResponse({ error: errorMessage }, 400);
    }

    console.log('🎯 [STRIPE CHECKOUT] Returning session data:', {
      sessionId: session.id,
      url: session.url,
      hasUrl: !!session.url
    });

    return corsResponse({ sessionId: session.id, url: session.url });
  } catch (error: any) {
    console.error(`❌ [STRIPE CHECKOUT] Unexpected error: ${error.message}`);
    console.error('Full error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      type: error.type,
      code: error.code
    });
    return corsResponse({ error: error.message }, 500);
  }
});

type ExpectedType = 'string' | { values: string[] };
type Expectations<T> = { [K in keyof T]: ExpectedType };

function validateParameters<T extends Record<string, any>>(values: T, expected: Expectations<T>): string | undefined {
  for (const parameter in expected) {
    const expectation = expected[parameter];
    const value = values[parameter];

    if (expectation === 'string') {
      if (value == null) {
        return `Missing required parameter ${parameter}`;
      }
      if (typeof value !== 'string') {
        return `Expected parameter ${parameter} to be a string got ${JSON.stringify(value)}`;
      }
    } else {
      if (value == null) {
        return `Missing required parameter ${parameter}`;
      }
      if (!expectation.values.includes(value)) {
        return `Expected parameter ${parameter} to be one of ${expectation.values.join(', ')}`;
      }
    }
  }

  return undefined;
}