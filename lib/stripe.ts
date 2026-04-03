import Stripe from 'stripe';
import { createLogger } from '@/lib/logger';

const log = createLogger('stripe');

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe {
  if (stripeClient) return stripeClient;

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not set');
  }

  stripeClient = new Stripe(secretKey, {
    apiVersion: '2025-09-30.clover',
    typescript: true,
  });

  return stripeClient;
}

// Stripe configuration
export const STRIPE_CONFIG = {
  publicKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || '',
  secretKey: process.env.STRIPE_SECRET_KEY || '',
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
};

// Helper function to create Stripe checkout session
export async function createCheckoutSession(params: {
  lineItems: Array<{ price_data: Stripe.Checkout.SessionCreateParams.LineItem['price_data']; quantity: number }>;
  customerEmail?: string;
  metadata?: Record<string, string>;
  successUrl: string;
  cancelUrl: string;
}) {
  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: params.lineItems,
      mode: 'payment',
      customer_email: params.customerEmail,
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      metadata: params.metadata || {},
      allow_promotion_codes: true,
    });

    return session;
  } catch (error) {
    log.error('checkout_session_create_failed', {
      err: error instanceof Error ? error.message : 'unknown',
    });
    throw error;
  }
}

// Helper function to retrieve checkout session
export async function getCheckoutSession(sessionId: string) {
  try {
    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return session;
  } catch (error) {
    log.error('checkout_session_retrieve_failed', {
      err: error instanceof Error ? error.message : 'unknown',
    });
    throw error;
  }
}

// Helper function to construct line items from cart
export function constructLineItems(cartItems: Array<{
  title: string;
  priceCents: number;
  quantity: number;
  modelId: string;
}>) {
  return cartItems.map(item => ({
    price_data: {
      currency: 'usd',
      product_data: {
        name: item.title,
        metadata: {
          model_id: item.modelId,
        },
      },
      unit_amount: item.priceCents,
    },
    quantity: item.quantity,
  }));
}

