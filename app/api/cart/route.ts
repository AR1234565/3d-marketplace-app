import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { notifyCartItemAdded } from '@/lib/notificationHelpers';

const AddToCartSchema = z.object({
  modelId: z.string().uuid(),
  quantity: z.number().int().min(1).optional().default(1),
});

// GET /api/cart - Get user's cart with items
export async function GET(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's cart
    const { data: cart, error: cartError } = await supabaseAdmin
      .from('carts')
      .select('id, created_at, updated_at')
      .eq('user_id', user.id)
      .single();

    if (cartError || !cart) {
      // No cart exists yet, return empty cart
      return NextResponse.json({
        id: null,
        items: [],
        totalItems: 0,
        totalAmountCents: 0
      });
    }

    // Get cart items with model details
    const { data: cartItems, error: itemsError } = await supabaseAdmin
      .from('cart_items')
      .select(`
        id,
        quantity,
        created_at,
        models:model_id (
          id,
          title,
          description,
          price_cents,
          status,
          owner_id,
          model_files!left (
            storage_path,
            file_type
          )
        )
      `)
      .eq('cart_id', cart.id);

    if (itemsError) {
      console.error('Error fetching cart items:', itemsError);
      return NextResponse.json({ error: 'Failed to fetch cart items' }, { status: 500 });
    }

    // Transform items to include signed URLs
    const items = await Promise.all((cartItems || []).map(async (item: any) => {
      const model = item.models;
      
      // Get thumbnail
      const thumbnail = model.model_files?.find((f: any) => f.file_type === 'thumbnail');
      let thumbnailUrl = null;
      
      if (thumbnail?.storage_path) {
        const { data } = await supabaseAdmin
          .storage
          .from('models')
          .createSignedUrl(thumbnail.storage_path, 3600);
        thumbnailUrl = data?.signedUrl;
      }

      return {
        id: item.id,
        modelId: model.id,
        title: model.title,
        description: model.description,
        priceCents: model.price_cents,
        quantity: item.quantity,
        thumbnailUrl,
        createdAt: item.created_at
      };
    }));

    // Calculate totals
    const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmountCents = items.reduce((sum, item) => sum + (item.priceCents * item.quantity), 0);

    return NextResponse.json({
      id: cart.id,
      items,
      totalItems,
      totalAmountCents,
      createdAt: cart.created_at,
      updatedAt: cart.updated_at
    });
  } catch (error) {
    console.error('Cart GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/cart - Add item to cart
export async function POST(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = AddToCartSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'modelId is required' }, { status: 400 });
    }
    const { modelId, quantity } = parsed.data;

    // Verify model exists and is purchasable
    const { data: model, error: modelError } = await supabaseAdmin
      .from('models')
      .select('id, title, price_cents, status, owner_id')
      .eq('id', modelId)
      .single();

    if (modelError || !model) {
      return NextResponse.json({ error: 'Model not found' }, { status: 404 });
    }

    if (model.status !== 'LIVE') {
      return NextResponse.json({ error: 'Model is not available for purchase' }, { status: 400 });
    }

    if (model.owner_id === user.id) {
      return NextResponse.json({ error: 'You cannot add your own model to cart' }, { status: 400 });
    }

    // Get or create cart
    let { data: cart } = await supabaseAdmin
      .from('carts')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!cart) {
      const { data: newCart, error: createError } = await supabaseAdmin
        .from('carts')
        .insert({ user_id: user.id })
        .select('id')
        .single();

      if (createError) {
        console.error('Error creating cart:', createError);
        return NextResponse.json({ error: 'Failed to create cart' }, { status: 500 });
      }
      cart = newCart;
    }

    // Check if item already exists in cart
    const { data: existingItem } = await supabaseAdmin
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cart.id)
      .eq('model_id', modelId)
      .single();

    if (existingItem) {
      // Update quantity
      const { error: updateError } = await supabaseAdmin
        .from('cart_items')
        .update({ quantity: existingItem.quantity + quantity, updated_at: new Date().toISOString() })
        .eq('id', existingItem.id);

      if (updateError) {
        console.error('Error updating cart item:', updateError);
        return NextResponse.json({ error: 'Failed to update cart item' }, { status: 500 });
      }
    } else {
      // Insert new item
      const { error: insertError } = await supabaseAdmin
        .from('cart_items')
        .insert({
          cart_id: cart.id,
          model_id: modelId,
          quantity
        });

      if (insertError) {
        console.error('Error adding cart item:', insertError);
        return NextResponse.json({ error: 'Failed to add item to cart' }, { status: 500 });
      }
    }

      // Create notification
      await notifyCartItemAdded(user.id, model.title, model.id);

      return NextResponse.json({ 
        success: true, 
        message: 'Item added to cart',
        cartId: cart.id 
      }, { status: 200 });
  } catch (error) {
    console.error('Cart POST error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/cart - Clear entire cart
export async function DELETE(req: NextRequest) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's cart
    const { data: cart } = await supabaseAdmin
      .from('carts')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!cart) {
      return NextResponse.json({ success: true, message: 'Cart already empty' });
    }

    // Delete all cart items
    const { error: deleteError } = await supabaseAdmin
      .from('cart_items')
      .delete()
      .eq('cart_id', cart.id);

    if (deleteError) {
      console.error('Error clearing cart:', deleteError);
      return NextResponse.json({ error: 'Failed to clear cart' }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Cart cleared' });
  } catch (error) {
    console.error('Cart DELETE error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

