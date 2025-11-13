import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createCheckoutSession, constructLineItems } from '@/lib/stripe';

// POST /api/checkout - Create Stripe checkout session
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { items } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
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
    console.error('Checkout error:', error);
    return NextResponse.json({ 
      error: error.message || 'Failed to create checkout session' 
    }, { status: 500 });
  }
}

