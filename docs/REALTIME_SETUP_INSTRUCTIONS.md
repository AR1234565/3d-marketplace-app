# Real-time Messaging Setup Instructions

## Overview
The messaging system uses Supabase real-time subscriptions to deliver messages instantly between users.

## Database Setup Required

### Step 1: Enable Realtime on Messages Table

Go to your Supabase Dashboard:
1. Navigate to **Database** → **Replication**
2. Find the `messages` table
3. Click the toggle to **enable** replication for `messages`

OR using SQL in the Supabase SQL Editor:

```sql
-- Enable realtime for messages table
ALTER TABLE messages REPLICA IDENTITY FULL;
```

### Step 2: Verify Realtime is Enabled

Check if realtime is enabled:
```sql
SELECT schemaname, tablename, replicaidentity 
FROM pg_tables 
WHERE tablename = 'messages';
```

Should show `replicaidentity = 'f'` (full replica identity).

## How It Works

1. **Real-time Subscription**: When a user opens a conversation, the app subscribes to INSERT events on the `messages` table filtered by `conversation_id`.

2. **Polling Fallback**: Every 5 seconds, messages are refreshed as a fallback in case real-time subscription fails.

3. **No Loading States**: Real-time updates and polling don't show loading spinners to provide a seamless experience.

## Testing

1. Open the messaging page in two different browser sessions (or tabs)
2. In one tab, send a message
3. In the other tab, you should see the message appear **instantly** without refreshing
4. Check the browser console for "New message received:" logs

## Troubleshooting

### Messages not updating in real-time?

1. **Check Realtime is enabled**: Follow Step 1 above
2. **Check console**: Look for any errors in the browser console
3. **Check Supabase Dashboard**: Go to Logs → Realtime to see if there are any subscription errors

### Still not working?

The polling fallback (every 5 seconds) should still update messages, so even if real-time fails, messages will appear within 5 seconds.

## Files Modified

- `app/messages/[conversationId]/page.tsx` - Added real-time subscriptions and polling fallback

