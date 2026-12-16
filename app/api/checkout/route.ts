import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createCheckoutSession, constructLineItems } from '@/lib/stripe';
import { checkRateLimit } from '@/lib/rateLimit';
import { createRequestLogger } from '@/lib/logger';
import { trackError } from '@/lib/monitoring';
import { sendOpsAlert } from '@/lib/email';

const ENDPOINT = '/api/checkout';

const CheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        model_id: z.string().uuid().optional(),
        id: z.string().uuid().optional(),
        quantity: z.number().int().positive().optional(),
      })
    )
    .min(1),
});

const CHECKOUT_WINDOW_MS = 60 * 60 * 1000;
const CHECKOUT_MAX_ATTEMPTS = 15;

// POST /api/checkout - Create Stripe checkout session
export async function POST(req: NextRequest) {
  const log = createRequestLogger(req, 'api.checkout');
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rateLimit = checkRateLimit(`checkout:${user.id}`, {
      windowMs: CHECKOUT_WINDOW_MS,
      max: CHECKOUT_MAX_ATTEMPTS,
    });
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many checkout attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const parsed = CheckoutSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    // Get user's cart
    const { data: cart } = await supabaseAdmin
      .from('carts')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!cart) {
      return NextResponse.json({ error: 'Cart not found' }, { status: 404 });
    }

    // Get full cart items with model details
    const { data: cartItems, error: cartError } = await supabaseAdmin
      .from('cart_items')
      .select(`
        quantity,
        models:model_id (
          id,
          title,
          price_cents,
          status
        )
      `)
      .eq('cart_id', cart.id);

    if (cartError || !cartItems || cartItems.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    // Validate all items are LIVE
    const invalidItems = cartItems.filter((item: any) => item.models.status !== 'LIVE');
    if (invalidItems.length > 0) {
      return NextResponse.json({ 
        error: 'Some items are no longer available', 
        invalidItems: invalidItems.map((i: any) => i.models.title)
      }, { status: 400 });
    }

    // Convert to Stripe line items
    const lineItems = cartItems.map((item: any) => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.models.title,
          metadata: {
            model_id: item.models.id,
          },
        },
        unit_amount: item.models.price_cents,
      },
      quantity: item.quantity,
    }));

    // Create Stripe checkout session
    const origin = req.headers.get('origin') || 'http://localhost:3000';
    const session = await createCheckoutSession({
      lineItems,
      customerEmail: user.email,
      metadata: {
        user_id: user.id,
        cart_id: cart.id,
      },
      successUrl: `${origin}/orders?success=true`,
      cancelUrl: `${origin}/cart?canceled=true`,
    });

    return NextResponse.json({
      sessionId: session.id,
      url: session.url,
    });
  } catch (error: any) {
    log.error('checkout_failed', { err: error?.message });
    trackError(ENDPOINT, 'POST', error as Error);
    await sendOpsAlert('Checkout session creation failed', { error: error?.message });
    return NextResponse.json({
      error: error.message || 'Failed to create checkout session'
    }, { status: 500 });
  }
}

