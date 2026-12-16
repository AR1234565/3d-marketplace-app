import { NextRequest, NextResponse } from 'next/server';
import { getStripe, STRIPE_CONFIG } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { notifyOrderEvent, notifyPaymentEvent, notifyLicenseGranted, notifyDownloadAvailable } from '@/lib/notificationHelpers';
import { createLogger } from '@/lib/logger';
import { trackError } from '@/lib/monitoring';
import { sendOpsAlert, sendOrderReceiptEmail } from '@/lib/email';
import Stripe from 'stripe';

const log = createLogger('api.webhooks.stripe');
const ENDPOINT = '/api/webhooks/stripe';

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
    log.error('signature_verification_failed', { err: err?.message });
    trackError(ENDPOINT, 'POST', err as Error);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  log.debug('webhook_received', { eventType: event.type, eventId: event.id });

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
        log.debug('unhandled_event_type', { eventType: event.type });
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    log.error('webhook_handler_failed', { err: error?.message, eventType: event.type });
    trackError(ENDPOINT, 'POST', error as Error);
    await sendOpsAlert('Stripe webhook handler failed', {
      eventType: event.type,
      eventId: event.id,
      error: error?.message,
    });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Handle successful checkout
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  log.debug('processing_checkout_completion', { sessionId: session.id });

  const userId = session.metadata?.user_id;
  const cartId = session.metadata?.cart_id;

  if (!userId || !cartId) {
    log.error('checkout_missing_metadata', { sessionId: session.id });
    return;
  }

  try {
    // Get cart items (read-only; the RPC below does all the writes atomically)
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
      log.error('checkout_no_cart_items', { sessionId: session.id, cartId });
      return;
    }

    const items = cartItems
      .map((item: any) => {
        const model = Array.isArray(item.models) ? item.models[0] : item.models;
        if (!model) return null;
        return {
          model_id: model.id,
          model_title: model.title,
          price_cents: model.price_cents,
          quantity: item.quantity,
        };
      })
      .filter(Boolean);

    const totalAmountCents = items.reduce(
      (sum, item: any) => sum + item.price_cents * item.quantity,
      0
    );

    // Atomic + idempotent: order, order_items, payment, license_agreements, cart
    // clear all happen inside one Postgres function. Safe to retry on Stripe's
    // automatic webhook redelivery — same session.id returns the existing order.
    const { data: result, error: rpcError } = await supabaseAdmin.rpc(
      'complete_stripe_checkout',
      {
        p_user_id: userId,
        p_cart_id: cartId,
        p_session_id: session.id,
        p_payment_intent_id: (session.payment_intent as string) || null,
        p_customer_email: session.customer_email || null,
        p_items: items,
      }
    );

    if (rpcError || !result) {
      log.error('checkout_rpc_failed', { err: rpcError?.message, sessionId: session.id });
      trackError(ENDPOINT, 'POST', rpcError?.message || 'complete_stripe_checkout RPC returned no result', userId);
      await sendOpsAlert('Paid checkout failed to complete', {
        sessionId: session.id,
        userId,
        error: rpcError?.message || 'no result from RPC',
      });
      return;
    }

    const orderId: string = result.order_id;
    const alreadyExisted: boolean = result.already_existed;
    const insertedOrderItems: Array<{ id: string; model_id: string; model_title: string }> =
      result.order_items || [];

    if (alreadyExisted) {
      log.debug('checkout_idempotent_noop', { sessionId: session.id, orderId });
      return;
    }

    // Create notifications for order completion
    await notifyOrderEvent(userId, orderId, 'completed', { sessionId: session.id });
    await notifyPaymentEvent(userId, session.payment_intent as string, 'succeeded', totalAmountCents);

    // Create license notifications for each item
    for (const orderItem of insertedOrderItems) {
      await notifyLicenseGranted(
        userId,
        orderItem.model_title,
        orderItem.model_id,
        orderItem.id,
        'personal'
      );
      await notifyDownloadAvailable(userId, orderItem.model_title, orderItem.model_id, orderId);
    }

    // Buyer-facing receipt — separate from the ops alerts above, and best-effort:
    // a failed email should never undo an already-completed, paid order.
    if (session.customer_email) {
      await sendOrderReceiptEmail({
        to: session.customer_email,
        orderId,
        items: items.map((item: any) => ({
          title: item.model_title,
          priceCents: item.price_cents,
          quantity: item.quantity,
        })),
        totalAmountCents,
      });
    }

    log.debug('checkout_processed_successfully', { orderId });
  } catch (error: any) {
    log.error('checkout_processing_exception', { err: error?.message, sessionId: session.id });
    trackError(ENDPOINT, 'POST', error as Error, userId);
    await sendOpsAlert('Paid checkout threw an unhandled exception', {
      sessionId: session.id,
      userId,
      error: error?.message,
    });
  }
}

// Handle successful payment
async function handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent) {
  log.debug('payment_succeeded', { paymentIntentId: paymentIntent.id });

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
  } catch (error: any) {
    log.error('payment_status_update_failed', { err: error?.message, paymentIntentId: paymentIntent.id });
  }
}

// Handle failed payment
async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
  log.debug('payment_failed', { paymentIntentId: paymentIntent.id });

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
  } catch (error: any) {
    log.error('failed_payment_update_exception', { err: error?.message, paymentIntentId: paymentIntent.id });
  }
}
