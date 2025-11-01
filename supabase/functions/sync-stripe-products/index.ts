import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY')!;
const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

const stripe = new Stripe(stripeSecret, {
  appInfo: {
    name: 'DTF Portal Sync',
    version: '1.0.0',
  },
});

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

Deno.serve(async (req) => {
  try {
    if (req.method === 'OPTIONS') {
      return new Response(null, {
        status: 200,
        headers: corsHeaders,
      });
    }

    if (req.method !== 'GET' && req.method !== 'POST') {
      return new Response(
        JSON.stringify({ error: 'Method not allowed' }),
        {
          status: 405,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Check for authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Verify the user is authenticated
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: getUserError } = await supabase.auth.getUser(token);

    if (getUserError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid or expired token' }),
        {
          status: 401,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    // Check if user is admin
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();

    if (profileError || !profile?.is_admin) {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        {
          status: 403,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }
    console.log('🔄 Starting Stripe products sync...');

    // Fetch all products from Stripe
    const products = await stripe.products.list({
      active: true,
      expand: ['data.default_price'],
      limit: 100,
    });

    console.log(`📦 Found ${products.data.length} products in Stripe`);

    // Transform Stripe products to our format
    const transformedProducts = products.data
      .filter(product => product.default_price && typeof product.default_price === 'object')
      .map(product => {
        const price = product.default_price as Stripe.Price;
        
        return {
          id: product.id,
          priceId: price.id,
          name: product.name,
          description: product.description || `${product.name} transfer sheet`,
          mode: 'payment' as const,
          price: price.unit_amount ? price.unit_amount / 100 : 0, // Convert from cents to pounds
          currency: (price.currency || 'GBP').toUpperCase(),
          active: product.active,
          created: product.created,
          metadata: product.metadata,
        };
      })
      .sort((a, b) => {
        // Sort by name, with smaller sizes first
        const aSize = parseFloat(a.name.match(/\{([\d.]+)m\}/)?.[1] || '0');
        const bSize = parseFloat(b.name.match(/\{([\d.]+)m\}/)?.[1] || '0');
        return aSize - bSize;
      });

    console.log(`✅ Transformed ${transformedProducts.length} products`);

    return new Response(
      JSON.stringify({
        success: true,
        products: transformedProducts,
        count: transformedProducts.length,
        synced_at: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );

  } catch (error: any) {
    console.error('❌ Stripe sync error:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to sync products',
        details: error.type || 'unknown_error',
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});