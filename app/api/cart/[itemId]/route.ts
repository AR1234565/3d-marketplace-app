import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from "@/lib/logger";

const log = createLogger("api.cart");

interface RouteParams {
  params: {
    itemId: string;
  };
}

const UpdateCartItemSchema = z.object({
  quantity: z.number().int().min(1),
});

// PUT /api/cart/[itemId] - Update cart item quantity
export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = UpdateCartItemSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'quantity must be at least 1' }, { status: 400 });
    }
    const { quantity } = parsed.data;

    // Verify cart item belongs to user
    const { data: cartItem, error: itemError } = await supabaseAdmin
      .from('cart_items')
      .select(`
        id,
        cart_id,
        quantity,
        carts!inner (
          user_id
        )
      `)
      .eq('id', params.itemId)
      .single();

    if (itemError || !cartItem) {
      return NextResponse.json({ error: 'Cart item not found' }, { status: 404 });
    }

    // Type assertion needed for joined data
    const cart = cartItem.carts as any;
    if (cart.user_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Update quantity
    const { error: updateError } = await supabaseAdmin
      .from('cart_items')
      .update({ 
        quantity,
        updated_at: new Date().toISOString()
      })
      .eq('id', params.itemId);

    if (updateError) {
      log.error('Error updating cart item:', { detail: updateError });
      return NextResponse.json({ error: 'Failed to update cart item' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Cart item updated',
      quantity 
    });
  } catch (error) {
    log.error('Cart item PUT error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/cart/[itemId] - Remove item from cart
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify cart item belongs to user
    const { data: cartItem, error: itemError } = await supabaseAdmin
      .from('cart_items')
      .select(`
        id,
        carts!inner (
          user_id
        )
      `)
      .eq('id', params.itemId)
      .single();

    if (itemError || !cartItem) {
      return NextResponse.json({ error: 'Cart item not found' }, { status: 404 });
    }

    // Type assertion needed for joined data
    const cart = cartItem.carts as any;
    if (cart.user_id !== user.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    // Delete item
    const { error: deleteError } = await supabaseAdmin
      .from('cart_items')
      .delete()
      .eq('id', params.itemId);

    if (deleteError) {
      log.error('Error deleting cart item:', { detail: deleteError });
      return NextResponse.json({ error: 'Failed to remove item from cart' }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Item removed from cart' 
    });
  } catch (error) {
    log.error('Cart item DELETE error:', { detail: error });
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

