import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import Stripe from 'npm:stripe@17.7.0';
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY')!;
const stripeWebhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')!;
const stripe = new Stripe(stripeSecret, {
  appInfo: {
    name: 'Bolt Integration',
    version: '1.0.0',
  },
});

const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

Deno.serve(async (req) => {
  try {
    // Handle OPTIONS request for CORS preflight
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204 });
    }

    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405 });
    }

    // get the signature from the header
    const signature = req.headers.get('stripe-signature');

    if (!signature) {
      return new Response('No signature found', { status: 400 });
    }

    // get the raw body
    const body = await req.text();

    // verify the webhook signature
    let event: Stripe.Event;

    try {
      event = await stripe.webhooks.constructEventAsync(body, signature, stripeWebhookSecret);
    } catch (error: any) {
      console.error(`Webhook signature verification failed: ${error.message}`);
      return new Response(`Webhook signature verification failed: ${error.message}`, { status: 400 });
    }

    EdgeRuntime.waitUntil(handleEvent(event));

    return Response.json({ received: true });
  } catch (error: any) {
    console.error('Error processing webhook:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
});

async function handleEvent(event: Stripe.Event) {
  const stripeData = event?.data?.object ?? {};

  if (!stripeData) {
    return;
  }

  if (!('customer' in stripeData)) {
    return;
  }

  // for one time payments, we only listen for the checkout.session.completed event
  if (event.type === 'payment_intent.succeeded' && event.data.object.invoice === null) {
    return;
  }

  const { customer: customerId } = stripeData;

  if (!customerId || typeof customerId !== 'string') {
    console.error(`No customer received on event: ${JSON.stringify(event)}`);
  } else {
    let isSubscription = true;

    if (event.type === 'checkout.session.completed') {
      const { mode } = stripeData as Stripe.Checkout.Session;

      isSubscription = mode === 'subscription';

      console.info(`Processing ${isSubscription ? 'subscription' : 'one-time payment'} checkout session`);
      
      // For one-time payments, also update the order status in our orders table
      if (!isSubscription) {
        const session = stripeData as Stripe.Checkout.Session;
        const { metadata } = session;
        
        if (metadata && metadata.orderId) {
          console.info(`Updating order ${metadata.orderId} status to completed`);
          
          // Calculate total meters for this order and update user profile
          await updateUserTotalMeters(metadata.orderId);
          
          const { error: updateOrderError } = await supabase
            .from('orders')
            .update({ 
              status: 'completed',
              payment_intent_id: session.payment_intent,
              updated_at: new Date().toISOString()
            })
            .eq('id', metadata.orderId);
            
          if (updateOrderError) {
            console.error('Failed to update order status:', updateOrderError);
          } else {
            console.info(`Successfully updated order ${metadata.orderId} to completed`);
          }
        }
      }
    }

    const { mode, payment_status } = stripeData as Stripe.Checkout.Session;

    if (isSubscription) {
      console.info(`Starting subscription sync for customer: ${customerId}`);
      await syncCustomerFromStripe(customerId);
    } else if (mode === 'payment' && payment_status === 'paid') {
      try {
        // Extract the necessary information from the session
        const {
          id: checkout_session_id,
          payment_intent,
          amount_subtotal,
          amount_total,
          currency,
        } = stripeData as Stripe.Checkout.Session;

        // Insert the order into the stripe_orders table
        const { error: orderError } = await supabase.from('stripe_orders').insert({
          checkout_session_id,
          payment_intent_id: payment_intent,
          customer_id: customerId,
          amount_subtotal,
          amount_total,
          currency,
          payment_status,
          status: 'completed', // assuming we want to mark it as completed since payment is successful
        });

        if (orderError) {
          console.error('Error inserting order:', orderError);
          return;
        }
        console.info(`Successfully processed one-time payment for session: ${checkout_session_id}`);
      } catch (error) {
        console.error('Error processing one-time payment:', error);
      }
    }
  }
}

async function updateUserTotalMeters(orderId: string) {
  try {
    console.info(`Calculating meters for order ${orderId}`);
    
    // Fetch order with items and user info
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        user_id,
        order_items (
          product_name,
          number_of_sheets
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError) {
      console.error('Failed to fetch order for meters calculation:', orderError);
      return;
    }

    if (!order || !order.order_items) {
      console.warn('No order items found for meters calculation');
      return;
    }

    // Calculate total meters for this order
    let orderTotalMeters = 0;
    
    for (const item of order.order_items) {
      // Extract meters from product name (e.g., "DTF Sheet {0.10m}" -> 0.10)
      const meterMatch = item.product_name?.match(/\{([\d.]+)m\}/);
      if (meterMatch) {
        const metersPerSheet = parseFloat(meterMatch[1]);
        const totalMetersForItem = metersPerSheet * item.number_of_sheets;
        orderTotalMeters += totalMetersForItem;
        
        console.info(`Item: ${item.product_name}, ${item.number_of_sheets} sheets × ${metersPerSheet}m = ${totalMetersForItem}m`);
      } else {
        console.warn(`Could not extract meters from product name: ${item.product_name}`);
      }
    }

    console.info(`Total meters for order ${orderId}: ${orderTotalMeters}m`);

    if (orderTotalMeters > 0) {
      // Update user's total meters
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          total_meters_ordered: supabase.sql`total_meters_ordered + ${orderTotalMeters}`,
          updated_at: new Date().toISOString()
        })
        .eq('id', order.user_id);

      if (updateError) {
        console.error('Failed to update user total meters:', updateError);
      } else {
        console.info(`Successfully added ${orderTotalMeters}m to user ${order.user_id} total meters`);
      }
    }
  } catch (error) {
    console.error('Error in updateUserTotalMeters:', error);
  }
}

// based on the excellent https://github.com/t3dotgg/stripe-recommendations
async function syncCustomerFromStripe(customerId: string) {
  try {
    // fetch latest subscription data from Stripe
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      limit: 1,
      status: 'all',
      expand: ['data.default_payment_method'],
    });

    // TODO verify if needed
    if (subscriptions.data.length === 0) {
      console.info(`No active subscriptions found for customer: ${customerId}`);
      const { error: noSubError } = await supabase.from('stripe_subscriptions').upsert(
        {
          customer_id: customerId,
          subscription_status: 'not_started',
        },
        {
          onConflict: 'customer_id',
        },
      );

      if (noSubError) {
        console.error('Error updating subscription status:', noSubError);
        throw new Error('Failed to update subscription status in database');
      }
    }

    // assumes that a customer can only have a single subscription
    const subscription = subscriptions.data[0];

    // store subscription state
    const { error: subError } = await supabase.from('stripe_subscriptions').upsert(
      {
        customer_id: customerId,
        subscription_id: subscription.id,
        price_id: subscription.items.data[0].price.id,
        current_period_start: subscription.current_period_start,
        current_period_end: subscription.current_period_end,
        cancel_at_period_end: subscription.cancel_at_period_end,
        ...(subscription.default_payment_method && typeof subscription.default_payment_method !== 'string'
          ? {
              payment_method_brand: subscription.default_payment_method.card?.brand ?? null,
              payment_method_last4: subscription.default_payment_method.card?.last4 ?? null,
            }
          : {}),
        status: subscription.status,
      },
      {
        onConflict: 'customer_id',
      },
    );

    if (subError) {
      console.error('Error syncing subscription:', subError);
      throw new Error('Failed to sync subscription in database');
    }
    console.info(`Successfully synced subscription for customer: ${customerId}`);
  } catch (error) {
    console.error(`Failed to sync subscription for customer ${customerId}:`, error);
    throw error;
  }
}