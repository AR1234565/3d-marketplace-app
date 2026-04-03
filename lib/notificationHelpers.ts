import { supabaseAdmin } from '@/lib/supabaseAdmin';
import { createLogger } from '@/lib/logger';

const log = createLogger('notifications');

// Notification type definitions for TypeScript
export type NotificationType = 
  // Moderation
  | 'moderation_decision' | 'flag_status' | 'role_change' | 'bulk_operation'
  | 'content_approved' | 'content_rejected' | 'flag_resolved' | 'content_flagged' | 'flag_confirmation'
  // Commerce
  | 'order_placed' | 'order_completed' | 'order_failed' | 'payment_succeeded' | 'payment_failed'
  | 'cart_item_added' | 'license_granted' | 'download_available'
  // Messaging
  | 'new_message' | 'conversation_started' | 'message_read' | 'mention'
  // Community
  | 'thread_reply' | 'comment_reply' | 'thread_liked' | 'comment_liked'
  | 'blog_liked' | 'tutorial_liked' | 'thread_pinned' | 'thread_locked'
  | 'comment_deleted' | 'thread_deleted' | 'blog_published' | 'tutorial_published'
  | 'achievement_earned' | 'tournament_update' | 'content_approved_community' | 'content_rejected_community';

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
      log.error('create_failed', { type, err: error.message });
      return false;
    }

    return true;
  } catch (error) {
    log.error('create_unexpected', {
      err: error instanceof Error ? error.message : 'unknown',
    });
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
      log.error('bulk_insert_failed', { err: error.message });
      failed = userIds.length;
    } else {
      success = userIds.length;
    }
  } catch (error) {
    log.error('bulk_insert_unexpected', {
      err: error instanceof Error ? error.message : 'unknown',
    });
    failed = userIds.length;
  }

  return { success, failed };
}

// ==============================================
// Community Notification Helpers
// ==============================================

/**
 * Notify user about a new reply to their thread
 */
export async function notifyThreadReply(
  threadAuthorId: string,
  replierId: string,
  threadId: string,
  threadTitle: string,
  replierName: string,
  commentPreview: string
): Promise<boolean> {
  // Don't notify if user is replying to their own thread
  if (threadAuthorId === replierId) {
    return false;
  }

  return createNotification({
    userId: threadAuthorId,
    type: 'thread_reply',
    title: `💬 New reply to "${threadTitle}"`,
    message: `${replierName} replied: ${commentPreview.length > 100 ? commentPreview.substring(0, 97) + '...' : commentPreview}`,
    linkUrl: `/community/thread/${threadId}`,
    metadata: { threadId, replierId, replierName, threadTitle },
  });
}

/**
 * Notify user about a reply to their comment
 */
export async function notifyCommentReply(
  commentAuthorId: string,
  replierId: string,
  threadId: string,
  commentId: string,
  replierName: string,
  replyPreview: string
): Promise<boolean> {
  // Don't notify if user is replying to their own comment
  if (commentAuthorId === replierId) {
    return false;
  }

  return createNotification({
    userId: commentAuthorId,
    type: 'comment_reply',
    title: `💬 ${replierName} replied to your comment`,
    message: replyPreview.length > 100 ? replyPreview.substring(0, 97) + '...' : replyPreview,
    linkUrl: `/community/thread/${threadId}#comment-${commentId}`,
    metadata: { threadId, commentId, replierId, replierName },
  });
}

/**
 * Notify user when their thread is liked
 */
export async function notifyThreadLiked(
  threadAuthorId: string,
  likerId: string,
  threadId: string,
  threadTitle: string,
  likerName: string
): Promise<boolean> {
  // Don't notify if user is liking their own thread
  if (threadAuthorId === likerId) {
    return false;
  }

  return createNotification({
    userId: threadAuthorId,
    type: 'thread_liked',
    title: `❤️ ${likerName} liked your thread`,
    message: `"${threadTitle}" received a like`,
    linkUrl: `/community/thread/${threadId}`,
    metadata: { threadId, likerId, likerName, threadTitle },
  });
}

/**
 * Notify user when their comment is liked
 */
export async function notifyCommentLiked(
  commentAuthorId: string,
  likerId: string,
  threadId: string,
  commentId: string,
  likerName: string
): Promise<boolean> {
  // Don't notify if user is liking their own comment
  if (commentAuthorId === likerId) {
    return false;
  }

  return createNotification({
    userId: commentAuthorId,
    type: 'comment_liked',
    title: `❤️ ${likerName} liked your comment`,
    message: 'Your comment received a like',
    linkUrl: `/community/thread/${threadId}#comment-${commentId}`,
    metadata: { threadId, commentId, likerId, likerName },
  });
}

/**
 * Notify user when their blog is liked
 */
export async function notifyBlogLiked(
  blogAuthorId: string,
  likerId: string,
  blogId: string,
  blogTitle: string,
  likerName: string
): Promise<boolean> {
  if (blogAuthorId === likerId) {
    return false;
  }

  return createNotification({
    userId: blogAuthorId,
    type: 'blog_liked',
    title: `❤️ ${likerName} liked your blog post`,
    message: `"${blogTitle}" received a like`,
    linkUrl: `/community/blogs/${blogId}`,
    metadata: { blogId, likerId, likerName, blogTitle },
  });
}

/**
 * Notify user when their tutorial is liked
 */
export async function notifyTutorialLiked(
  tutorialAuthorId: string,
  likerId: string,
  tutorialId: string,
  tutorialTitle: string,
  likerName: string
): Promise<boolean> {
  if (tutorialAuthorId === likerId) {
    return false;
  }

  return createNotification({
    userId: tutorialAuthorId,
    type: 'tutorial_liked',
    title: `❤️ ${likerName} liked your tutorial`,
    message: `"${tutorialTitle}" received a like`,
    linkUrl: `/community/tutorials/${tutorialId}`,
    metadata: { tutorialId, likerId, likerName, tutorialTitle },
  });
}

/**
 * Notify thread author when thread is pinned
 */
export async function notifyThreadPinned(
  threadAuthorId: string,
  threadId: string,
  threadTitle: string,
  moderatorName: string
): Promise<boolean> {
  return createNotification({
    userId: threadAuthorId,
    type: 'thread_pinned',
    title: `📌 Your thread was pinned`,
    message: `"${threadTitle}" has been pinned by a moderator`,
    linkUrl: `/community/thread/${threadId}`,
    metadata: { threadId, threadTitle, moderatorName },
  });
}

/**
 * Notify thread author when thread is locked
 */
export async function notifyThreadLocked(
  threadAuthorId: string,
  threadId: string,
  threadTitle: string,
  moderatorName: string
): Promise<boolean> {
  return createNotification({
    userId: threadAuthorId,
    type: 'thread_locked',
    title: `🔒 Your thread was locked`,
    message: `"${threadTitle}" has been locked by a moderator`,
    linkUrl: `/community/thread/${threadId}`,
    metadata: { threadId, threadTitle, moderatorName },
  });
}

/**
 * Notify comment author when comment is deleted
 */
export async function notifyCommentDeleted(
  commentAuthorId: string,
  threadId: string,
  commentId: string,
  moderatorName: string,
  reason?: string
): Promise<boolean> {
  return createNotification({
    userId: commentAuthorId,
    type: 'comment_deleted',
    title: `🗑️ Your comment was deleted`,
    message: reason 
      ? `A moderator deleted your comment: ${reason}`
      : 'A moderator deleted your comment',
    linkUrl: `/community/thread/${threadId}`,
    metadata: { threadId, commentId, moderatorName, reason },
  });
}

/**
 * Notify thread author when thread is deleted
 */
export async function notifyThreadDeleted(
  threadAuthorId: string,
  threadId: string,
  threadTitle: string,
  moderatorName: string,
  reason?: string
): Promise<boolean> {
  return createNotification({
    userId: threadAuthorId,
    type: 'thread_deleted',
    title: `🗑️ Your thread was deleted`,
    message: reason
      ? `"${threadTitle}" was deleted by a moderator: ${reason}`
      : `"${threadTitle}" was deleted by a moderator`,
    linkUrl: '/community',
    metadata: { threadId, threadTitle, moderatorName, reason },
  });
}

/**
 * Notify user when their content is approved (community)
 */
export async function notifyContentApproved(
  authorId: string,
  contentType: 'thread' | 'blog' | 'tutorial' | 'comment',
  contentId: string,
  contentTitle: string,
  moderatorName: string
): Promise<boolean> {
  const type = contentType === 'thread' ? 'content_approved_community' :
               contentType === 'blog' ? 'blog_published' :
               contentType === 'tutorial' ? 'tutorial_published' :
               'content_approved_community';

  const linkUrl = contentType === 'thread' ? `/community/thread/${contentId}` :
                  contentType === 'blog' ? `/community/blogs/${contentId}` :
                  contentType === 'tutorial' ? `/community/tutorials/${contentId}` :
                  '/community';

  return createNotification({
    userId: authorId,
    type: type as NotificationType,
    title: `✅ Your ${contentType} was approved`,
    message: `"${contentTitle}" has been approved and is now visible`,
    linkUrl,
    metadata: { contentType, contentId, contentTitle, moderatorName },
  });
}

/**
 * Notify user when their content is rejected (community)
 */
export async function notifyContentRejected(
  authorId: string,
  contentType: 'thread' | 'blog' | 'tutorial' | 'comment',
  contentId: string,
  contentTitle: string,
  moderatorName: string,
  reason?: string
): Promise<boolean> {
  return createNotification({
    userId: authorId,
    type: 'content_rejected_community',
    title: `❌ Your ${contentType} was rejected`,
    message: reason
      ? `"${contentTitle}" was rejected: ${reason}`
      : `"${contentTitle}" was rejected by a moderator`,
    linkUrl: '/community',
    metadata: { contentType, contentId, contentTitle, moderatorName, reason },
  });
}

/**
 * Notify user when they earn an achievement
 */
export async function notifyAchievementEarned(
  userId: string,
  achievementId: string,
  achievementName: string,
  achievementDescription: string
): Promise<boolean> {
  return createNotification({
    userId,
    type: 'achievement_earned',
    title: `🏆 Achievement Unlocked!`,
    message: `You earned "${achievementName}": ${achievementDescription}`,
    linkUrl: `/community/achievements/${achievementId}`,
    metadata: { achievementId, achievementName, achievementDescription },
  });
}

