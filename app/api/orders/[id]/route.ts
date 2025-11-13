import { NextRequest, NextResponse } from 'next/server';
import { getUserFromRequest } from '@/lib/authServer';
import { supabaseAdmin } from '@/lib/supabaseAdmin';

interface RouteParams {
  params: {
    id: string;
  };
}

// GET /api/orders/[id] - Get order details
export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get order
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('*')
      .eq('id', params.id)
      .eq('user_id', user.id)
      .single();

    if (orderError || !order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Get order items with model details
    const { data: orderItems, error: itemsError } = await supabaseAdmin
      .from('order_items')
      .select(`
        *,
        models:model_id (
          id,
          title,
          description,
          model_files!left (
            storage_path,
            file_type
          )
        )
      `)
      .eq('order_id', params.id);

    if (itemsError) {
      console.error('Error fetching order items:', itemsError);
      return NextResponse.json({ error: 'Failed to fetch order items' }, { status: 500 });
    }

    // Add signed URLs for downloadable files
    const itemsWithUrls = await Promise.all((orderItems || []).map(async (item: any) => {
      const model = item.models;
      const downloadFile = model.model_files?.find((f: any) => f.file_type === 'original');
      let downloadUrl = null;

      if (downloadFile?.storage_path) {
        const { data } = await supabaseAdmin
          .storage
          .from('models')
          .createSignedUrl(downloadFile.storage_path, 3600);
        downloadUrl = data?.signedUrl;
      }

      return {
        ...item,
        downloadUrl,
      };
    }));

    return NextResponse.json({
      ...order,
      items: itemsWithUrls,
    });
  } catch (error) {
    console.error('Order GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

