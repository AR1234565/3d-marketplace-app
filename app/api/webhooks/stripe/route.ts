import { NextRequest, NextResponse } from 'next/server';
import { getStripe, STRIPE_CONFIG } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { notifyOrderEvent, notifyPaymentEvent, notifyLicenseGranted, notifyDownloadAvailable } from '@/lib/notificationHelpers';
import Stripe from 'stripe';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// POST /api/webhooks/stripe - Handle Stripe webhooks
export async function POST(req: NextRequest) {
  const stripe = getStripe();
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');

  if (!signature) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      STRIPE_CONFIG.webhookSecret
    );
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  console.log('Stripe webhook received:', event.type);

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;

      case 'payment_intent.succeeded':
        await handlePaymentSucceeded(event.data.object as Stripe.PaymentIntent);
        break;

      case 'payment_intent.payment_failed':
        await handlePaymentFailed(event.data.object as Stripe.PaymentIntent);
        break;

      default:
        console.log('Unhandled webhook event type:', event.type);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error('Webhook handler error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Handle successful checkout
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  console.log('Processing checkout completion:', session.id);

  const userId = session.metadata?.user_id;
  const cartId = session.metadata?.cart_id;

  if (!userId || !cartId) {
    console.error('Missing metadata in checkout session');
    return;
  }

  try {
    // Get cart items
    const { data: cartItems } = await supabaseAdmin
      .from('cart_items')
      .select(`
        quantity,
        models:model_id (
          id,
          title,
          price_cents
        )
      `)
      .eq('cart_id', cartId);

    if (!cartItems || cartItems.length === 0) {
      console.error('No items found in cart');
      return;
    }

    // Calculate total
    const totalAmountCents = cartItems.reduce((sum, item: any) => {
      const model = Array.isArray(item.models) ? item.models[0] : item.models;
      const priceCents = model?.price_cents ?? 0;
      return sum + priceCents * item.quantity;
    }, 0);

    // Create order
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .insert({
        user_id: userId,
        status: 'completed',
        total_amount_cents: totalAmountCents,
        currency: 'USD',
        stripe_checkout_session_id: session.id,
        stripe_payment_intent_id: session.payment_intent as string,
        completed_at: new Date().toISOString(),
        metadata: {
          session_id: session.id,
          customer_email: session.customer_email,
        },
      })
      .select('id')
      .single();

    if (orderError) {
      console.error('Error creating order:', orderError);
      return;
    }

    // Create order items
    const orderItemsToInsert = cartItems
      .map((item: any) => {
        const model = Array.isArray(item.models) ? item.models[0] : item.models;
        if (!model) return null;
        return {
          order_id: order.id,
          model_id: model.id,
          model_title: model.title,
          price_cents: model.price_cents,
          quantity: item.quantity,
          subtotal_cents: model.price_cents * item.quantity,
        };
      })
      .filter(Boolean);

    const { data: insertedOrderItems, error: itemsError } = await supabaseAdmin
      .from('order_items')
      .insert(orderItemsToInsert as any)
      .select('id, model_id');

    if (itemsError) {
      console.error('Error creating order items:', itemsError);
    }

    // Create payment record
    if (session.payment_intent) {
      await supabaseAdmin
        .from('payments')
        .insert({
          order_id: order.id,
          user_id: userId,
          amount_cents: totalAmountCents,
          currency: 'USD',
          stripe_payment_intent_id: session.payment_intent as string,
          status: 'succeeded',
          succeeded_at: new Date().toISOString(),
          payment_method: 'card',
          metadata: {
            session_id: session.id,
          },
        });
    }

    // Create license agreements for each item
    for (const item of cartItems) {
      const model = Array.isArray((item as any).models) ? (item as any).models[0] : (item as any).models;
      if (!model) continue;
      await supabaseAdmin
        .from('license_agreements')
        .insert({
          user_id: userId,
          model_id: model.id,
          license_type: 'personal', // Default license type
          is_active: true,
          metadata: {
            order_id: order.id,
          },
        });
    }

    // Clear cart
    await supabaseAdmin
      .from('cart_items')
      .delete()
      .eq('cart_id', cartId);

    // Create notifications for order completion
    await notifyOrderEvent(userId, order.id, 'completed', { sessionId: session.id });
    await notifyPaymentEvent(userId, session.payment_intent as string, 'succeeded', totalAmountCents);

    // Create license notifications for each item
    for (const item of cartItems) {
      const model = Array.isArray((item as any).models) ? (item as any).models[0] : (item as any).models;
      if (!model) continue;

      const orderItem = (insertedOrderItems || []).find((oi: any) => oi.model_id === model.id);
      if (orderItem) {
        await notifyLicenseGranted(
          userId,
          model.title,
          model.id,
          (orderItem as any).id,
          'personal'
        );
        await notifyDownloadAvailable(userId, model.title, model.id, order.id);
      }
    }

    console.log('Checkout processed successfully:', order.id);
  } catch (error) {
    console.error('Error processing checkout:', error);
  }
}

// Handle successful payment
async function handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  console.log('Payment succeeded:', paymentIntent.id);

  try {
    // Update payment status
    await supabaseAdmin
      .from('payments')
      .update({
        status: 'succeeded',
        succeeded_at: new Date().toISOString(),
        stripe_charge_id: paymentIntent.latest_charge as string,
      })
      .eq('stripe_payment_intent_id', paymentIntent.id);
  } catch (error) {
    console.error('Error updating payment status:', error);
  }
}

// Handle failed payment
async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
  console.log('Payment failed:', paymentIntent.id);

  try {
    // Update payment status
    await supabaseAdmin
      .from('payments')
      .update({
        status: 'failed',
        failed_at: new Date().toISOString(),
        failure_reason: paymentIntent.last_payment_error?.message || 'Unknown error',
      })
      .eq('stripe_payment_intent_id', paymentIntent.id);

    // Update order status
    const { data: failedOrder } = await supabaseAdmin
      .from('orders')
      .select('id, user_id, total_amount_cents')
      .eq('stripe_payment_intent_id', paymentIntent.id)
      .single();

    if (failedOrder) {
      await supabaseAdmin
        .from('orders')
        .update({ status: 'failed' })
        .eq('id', failedOrder.id);
      
      // Notify user of failed payment
      await notifyOrderEvent(failedOrder.user_id, failedOrder.id, 'failed');
    }
  } catch (error) {
    console.error('Error updating failed payment:', error);
  }
}

