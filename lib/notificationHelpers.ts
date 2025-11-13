import { supabaseAdmin } from '@/lib/supabaseAdmin';

// Notification type definitions for TypeScript
export type NotificationType = 
  // Moderation
  | 'moderation_decision' | 'flag_status' | 'role_change' | 'bulk_operation'
  | 'content_approved' | 'content_rejected' | 'flag_resolved' | 'content_flagged' | 'flag_confirmation'
  // Commerce
  | 'order_placed' | 'order_completed' | 'order_failed' | 'payment_succeeded' | 'payment_failed'
  | 'cart_item_added' | 'license_granted' | 'download_available'
  // Messaging
  | 'new_message' | 'conversation_started' | 'message_read' | 'mention';

// Interface for notification creation
export interface CreateNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string;
  metadata?: Record<string, any>;
}

/**
 * Enterprise-grade notification creation helper
 * Handles all notification logic with error handling and logging
 */
export async function createNotification(params: CreateNotificationParams): Promise<boolean> {
  try {
    const { userId, type, title, message, linkUrl, metadata = {} } = params;

    const { error } = await supabaseAdmin
      .from('notifications')
      .insert({
        user_id: userId,
        type,
        title,
        message,
        link_url: linkUrl || null,
        metadata,
        status: 'unread',
      });

    if (error) {
      console.error(`[Notification] Failed to create ${type} notification for user ${userId}:`, error);
      return false;
    }

    console.log(`[Notification] Created ${type} notification for user ${userId}`);
    return true;
  } catch (error) {
    console.error('[Notification] Unexpected error creating notification:', error);
    return false;
  }
}

/**
 * Create notification for order events
 */
export async function notifyOrderEvent(
  userId: string,
  orderId: string,
  status: 'placed' | 'completed' | 'failed',
  metadata?: Record<string, any>
): Promise<boolean> {
  const type = status === 'placed' ? 'order_placed' :
               status === 'completed' ? 'order_completed' : 'order_failed';
  
  const title = status === 'placed' ? '📦 Order Placed' :
                status === 'completed' ? '✅ Order Completed' : '❌ Order Failed';
  
  const message = status === 'placed' ? 'Your order has been placed successfully!' :
                  status === 'completed' ? 'Your order is ready for download.' :
                  'Your order could not be processed. Please try again.';

  return createNotification({
    userId,
    type,
    title,
    message,
    linkUrl: `/orders/${orderId}`,
    metadata: { orderId, ...metadata },
  });
}

/**
 * Create notification for payment events
 */
export async function notifyPaymentEvent(
  userId: string,
  paymentId: string,
  status: 'succeeded' | 'failed',
  amountCents: number,
  metadata?: Record<string, any>
): Promise<boolean> {
  const type = status === 'succeeded' ? 'payment_succeeded' : 'payment_failed';
  
  const amount = (amountCents / 100).toFixed(2);
  
  const title = status === 'succeeded' ? '💳 Payment Successful' : '❌ Payment Failed';
  const message = status === 'succeeded' 
    ? `Your payment of $${amount} was successful!`
    : `Your payment of $${amount} could not be processed.`;

  return createNotification({
    userId,
    type,
    title,
    message,
    linkUrl: '/orders',
    metadata: { paymentId, amountCents, ...metadata },
  });
}

/**
 * Create notification for new messages
 */
export async function notifyNewMessage(
  recipientId: string,
  senderId: string,
  conversationId: string,
  messagePreview: string,
  senderName: string
): Promise<boolean> {
  return createNotification({
    userId: recipientId,
    type: 'new_message',
    title: `💬 New message from ${senderName}`,
    message: messagePreview.length > 100 ? messagePreview.substring(0, 97) + '...' : messagePreview,
    linkUrl: `/messages/${conversationId}`,
    metadata: { senderId, conversationId, senderName },
  });
}

/**
 * Create notification for cart item added
 */
export async function notifyCartItemAdded(
  userId: string,
  modelTitle: string,
  modelId: string
): Promise<boolean> {
  return createNotification({
    userId,
    type: 'cart_item_added',
    title: '🛒 Item Added to Cart',
    message: `${modelTitle} has been added to your cart`,
    linkUrl: `/cart`,
    metadata: { modelId, modelTitle },
  });
}

/**
 * Create notification for license granted (after purchase)
 */
export async function notifyLicenseGranted(
  userId: string,
  modelTitle: string,
  modelId: string,
  orderItemId: string,
  licenseType: string
): Promise<boolean> {
  return createNotification({
    userId,
    type: 'license_granted',
    title: '📜 License Granted',
    message: `You now have a ${licenseType} license for "${modelTitle}"`,
    linkUrl: `/models/${modelId}`,
    metadata: { modelId, modelTitle, orderItemId, licenseType },
  });
}

/**
 * Create notification for download availability
 */
export async function notifyDownloadAvailable(
  userId: string,
  modelTitle: string,
  modelId: string,
  orderId: string
): Promise<boolean> {
  return createNotification({
    userId,
    type: 'download_available',
    title: '⬇️ Download Available',
    message: `"${modelTitle}" is ready for download`,
    linkUrl: `/orders/${orderId}`,
    metadata: { modelId, modelTitle, orderId },
  });
}

/**
 * Bulk notification creation for enterprise scenarios
 * Used for mass notifications (e.g., platform announcements)
 */
export async function createBulkNotifications(
  userIds: string[],
  type: NotificationType,
  title: string,
  message: string,
  linkUrl?: string,
  metadata?: Record<string, any>
): Promise<{ success: number; failed: number }> {
  const notifications = userIds.map(userId => ({
    user_id: userId,
    type,
    title,
    message,
    link_url: linkUrl || null,
    metadata: metadata || {},
    status: 'unread',
  }));

  let success = 0;
  let failed = 0;

  try {
    const { error } = await supabaseAdmin
      .from('notifications')
      .insert(notifications);

    if (error) {
      console.error('[Notification] Bulk notification failed:', error);
      failed = userIds.length;
    } else {
      success = userIds.length;
    }
  } catch (error) {
    console.error('[Notification] Bulk notification error:', error);
    failed = userIds.length;
  }

  return { success, failed };
}

