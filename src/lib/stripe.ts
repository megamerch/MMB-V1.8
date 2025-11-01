import { loadStripe } from '@stripe/stripe-js';

const stripePublishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;

if (!stripePublishableKey || stripePublishableKey === 'your_stripe_publishable_key') {
  const error = 'VITE_STRIPE_PUBLISHABLE_KEY is not configured. Please set your Stripe publishable key in environment variables.';
  console.error(error);
  throw new Error(error);
}

if (!stripePublishableKey.startsWith('pk_')) {
  const error = `Invalid Stripe key format. Expected publishable key starting with "pk_", got: ${stripePublishableKey.substring(0, 8)}...`;
  console.error(error);
  throw new Error(error);
}

export const stripePromise = loadStripe(stripePublishableKey);