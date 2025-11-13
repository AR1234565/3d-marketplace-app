# 💳 Stripe Integration Setup Guide

**Created**: January 16, 2025  
**Status**: Ready for Configuration  
**Phase**: 3 - Stripe Integration

---

## 📋 **Overview**

This guide will help you set up Stripe for payment processing in the 3D Marketplace. The implementation is complete and ready for configuration.

---

## ✅ **What's Already Done**

- ✅ Stripe SDK installed (`stripe`, `@stripe/stripe-js`)
- ✅ Stripe client configured in `lib/stripe.ts`
- ✅ Checkout API created (`app/api/checkout/route.ts`)
- ✅ Webhook handler created (`app/api/webhooks/stripe/route.ts`)
- ✅ Database tables ready (orders, payments, licenses)
- ✅ Notification system integrated

---

## 🔧 **Step 1: Create Stripe Account**

1. Go to [https://stripe.com](https://stripe.com)
2. Sign up for a new account (or log in)
3. Complete account verification
4. You'll get your API keys immediately

---

## 🔑 **Step 2: Get Your API Keys**

### **Test Mode Keys** (Development)

1. In Stripe Dashboard, go to **Developers** → **API keys**
2. You'll see:
   - **Publishable key** (starts with `pk_test_...`)
   - **Secret key** (starts with `sk_test_...`) - Click "Reveal test key"

### **Production Keys** (When Going Live)

Switch to "Live mode" toggle and get production keys:
   - **Publishable key** (starts with `pk_live_...`)
   - **Secret key** (starts with `sk_live_...`)

---

## ⚙️ **Step 3: Configure Environment Variables**

Create a `.env.local` file in your project root (same directory as `package.json`):

```bash
# Supabase (Already configured)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Stripe Configuration (Add these)
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...  (Get this after setting up webhook)
```

### **Important Notes:**
- ✅ Use test keys during development
- ✅ Never commit `.env.local` to git (it's already in `.gitignore`)
- ✅ Use production keys only when deploying to production
- ⚠️ Keep your secret keys secure!

---

## 🌐 **Step 4: Set Up Webhook Endpoint**

### **For Local Development:**
1. Install Stripe CLI: [https://stripe.com/docs/stripe-cli](https://stripe.com/docs/stripe-cli)
2. Login to Stripe CLI:
   ```bash
   stripe login
   ```
3. Forward webhooks to local server:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
4. Copy the `whsec_...` key provided and add to `.env.local`

### **For Production:**
1. Go to Stripe Dashboard → **Developers** → **Webhooks**
2. Click **Add endpoint**
3. Endpoint URL: `https://your-domain.com/api/webhooks/stripe`
4. Select events to listen for:
   - ✅ `checkout.session.completed`
   - ✅ `payment_intent.succeeded`
   - ✅ `payment_intent.payment_failed`
5. Copy the **Signing secret** (`whsec_...`) and add to `.env.local`

---

## 🧪 **Step 5: Test the Integration**

### **Test Checkout Flow**

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Add a model to cart
3. Go through checkout
4. Use Stripe test card:
   - Card: `4242 4242 4242 4242`
   - Expiry: Any future date
   - CVC: Any 3 digits
   - ZIP: Any 5 digits

5. Complete checkout
6. Verify:
   - Order created in database
   - Notification sent to user
   - License granted
   - Download link available

### **Test Webhooks Locally**

1. Run Stripe CLI:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

2. Complete a test checkout
3. Check logs for webhook events received
4. Verify notifications created

---

## 🎯 **Step 6: Verify Database**

After testing, check your Supabase database:

```sql
-- Check orders created
SELECT * FROM orders ORDER BY created_at DESC LIMIT 5;

-- Check payments
SELECT * FROM payments ORDER BY created_at DESC LIMIT 5;

-- Check licenses
SELECT * FROM license_agreements ORDER BY created_at DESC LIMIT 5;

-- Check notifications
SELECT * FROM notifications WHERE type IN ('order_completed', 'payment_succeeded', 'license_granted') ORDER BY created_at DESC LIMIT 10;
```

---

## ✅ **Success Criteria**

Your setup is complete when:

- ✅ Can create checkout sessions
- ✅ Can process test payments
- ✅ Webhooks are received and processed
- ✅ Orders are created automatically
- ✅ Payments are tracked
- ✅ Licenses are granted
- ✅ Notifications are sent
- ✅ Download links are generated

---

## 🚨 **Common Issues**

### **Issue 1: "Missing Stripe Secret Key"**
- **Solution**: Check `.env.local` has `STRIPE_SECRET_KEY` set
- **Verify**: Restart dev server after adding env vars

### **Issue 2: "Webhook signature verification failed"**
- **Solution**: Use correct webhook secret for your environment
- **Test Mode**: Use secret from `stripe listen`
- **Production**: Use secret from webhook endpoint in Stripe Dashboard

### **Issue 3: "Checkout session not found"**
- **Solution**: Check Stripe account is in correct mode (test vs live)
- **Verify**: API keys match the mode

### **Issue 4: "Order not created after webhook"**
- **Solution**: Check webhook is receiving events
- **Verify**: Logs in Stripe Dashboard → Developers → Webhooks → Your endpoint
- **Check**: Console logs for webhook processing

---

## 📊 **Next Steps After Setup**

Once Stripe is configured:

1. ✅ **Test Payment Flow**: Complete end-to-end checkout
2. ✅ **Implement UI** (Phase 4): Create cart and checkout UI
3. ✅ **Test Notifications**: Verify all notification types work
4. ✅ **Production Deployment**: Switch to live keys before launch

---

## 🔗 **Additional Resources**

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Test Cards](https://stripe.com/docs/testing#cards)
- [Webhook Testing](https://stripe.com/docs/webhooks/test)
- [Stripe CLI](https://stripe.com/docs/stripe-cli)

---

## 📝 **Environment Variables Checklist**

Before testing, ensure you have:

- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `STRIPE_SECRET_KEY` ← Add this
- [ ] `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` ← Add this
- [ ] `STRIPE_WEBHOOK_SECRET` ← Add this (for webhooks)

---

**Ready for Testing**: Once you add the Stripe keys to `.env.local` and restart the server, you can start testing the checkout flow!

**Need Help?**: Check the logs, Stripe Dashboard, or refer to the implementation in `docs/COMMERCE_MESSAGING_PHASE2_COMPLETION.md`

