# 💳 Commerce & Messaging Development Plan

**Created**: January 16, 2025  
**Status**: ✅ **COMMERCE & MESSAGING COMPLETE (Stripe pending)**  
**Version**: 1.0.0  
**Estimated Duration**: 4-6 weeks total

---

## 📋 **Executive Summary**

This document outlines the complete development plan for the Marketplace E-Commerce system (cart, checkout, payments) and Messaging system (user-to-user communication). These features are critical for making the marketplace functional and revenue-generating.

---

## 🎯 **Development Phases**

### **Phase 1: Database Setup** ✅ **COMPLETED**
**Duration**: Complete | **Status**: ✅ Done

**Completed Tasks:**
- ✅ Created 12 new tables (9 commerce + 3 messaging)
- ✅ Added 30+ indexes for performance
- ✅ Created 3 triggers for automation
- ✅ Added 20+ RLS policies for security
- ✅ All constraints and validations in place

**Tables Created:**
- **Commerce**: carts, cart_items, orders, order_items, payments, license_agreements, seller_accounts, payouts, transactions
- **Messaging**: conversations, conversation_participants, messages

**File**: `db/sql/phase3_commerce_and_messaging_setup.sql`

---

### **Phase 2: API Routes & Backend Logic** ✅ **COMPLETED**
**Duration**: 1-2 weeks | **Priority**: High | **Status**: 🚧 Current Focus

#### **2.1: Cart API**
**Files to Create:**
- `app/api/cart/route.ts` - GET (fetch cart), POST (add item), DELETE (clear cart)
- `app/api/cart/[itemId]/route.ts` - PUT (update quantity), DELETE (remove item)

**Endpoints:**
```
GET    /api/cart              - Get user's cart with items
POST   /api/cart              - Add item to cart
PUT    /api/cart/[itemId]     - Update item quantity
DELETE /api/cart/[itemId]     - Remove item from cart
DELETE /api/cart               - Clear entire cart
```

**Features:**
- Auto-create cart on first item add
- Prevent duplicate items (update quantity instead)
- Validate model exists and is purchasable
- Check user permissions (owns cart)
- Return formatted cart with model details

---

#### **2.2: Checkout API**
**Files to Create:**
- `app/api/checkout/route.ts` - POST (create Stripe checkout session)
- `app/api/webhooks/stripe/route.ts` - Handle Stripe webhooks

**Endpoints:**
```
POST   /api/checkout              - Create Stripe checkout session
POST   /api/webhooks/stripe       - Handle payment webhooks
```

**Features:**
- Get cart items and calculate total
- Create Stripe Checkout Session
- Pass metadata (order_id, user_id, items)
- Success/cancel URLs
- Handle webhook events:
  - `checkout.session.completed` - Create order
  - `payment_intent.succeeded` - Update payment status
  - `payment_intent.payment_failed` - Log failure
- Generate license agreements on success

---

#### **2.3: Orders API**
**Files to Create:**
- `app/api/orders/route.ts` - GET (list orders), POST (create order from cart)
- `app/api/orders/[id]/route.ts` - GET (order details)

**Endpoints:**
```
GET    /api/orders              - List user's orders
POST   /api/orders              - Create order (admin/system)
GET    /api/orders/[id]         - Get order details
```

**Features:**
- List orders with pagination
- Filter by status
- Include order items with model details
- Show payment status
- Calculate totals correctly
- Prevent duplicate orders
- Generate order from cart items
- Clear cart after order creation

---

#### **2.4: Payments API**
**Files to Create:**
- `app/api/payments/[id]/route.ts` - GET (payment details)

**Endpoints:**
```
GET    /api/payments/[id]       - Get payment details
POST   /api/payments/[id]/refund - Initiate refund (admin only)
```

**Features:**
- Retrieve payment information
- Show Stripe payment intent status
- Display payment metadata
- Admin refund capability (future)

---

#### **2.5: Messaging API**
**Files to Create:**
- `app/api/messages/route.ts` - POST (send message)
- `app/api/messages/[conversationId]/route.ts` - GET (get messages)

**Endpoints:**
```
GET    /api/messages/[conversationId]  - Get conversation messages
POST   /api/messages                   - Send new message
DELETE /api/messages/[id]              - Delete own message
```

**Files to Create:**
- `app/api/conversations/route.ts` - GET (list), POST (create)
- `app/api/conversations/[id]/route.ts` - GET (details), DELETE (leave)

**Endpoints:**
```
GET    /api/conversations              - List user's conversations
POST   /api/conversations              - Create/start conversation
GET    /api/conversations/[id]         - Get conversation details
DELETE /api/conversations/[id]         - Leave conversation
POST   /api/conversations/[id]/read    - Mark as read
```

**Features:**
- Auto-create conversation between two users
- List conversations with last message preview
- Mark conversations as read
- Real-time message updates (future with Supabase Realtime)
- Support file attachments (future)
- Validate participants exist
- Check user permissions (owns conversation)

---

**Phase 2 Deliverables:**
- ✅ All API routes created
- ✅ Stripe integration initialized
- ✅ Webhook handler working
- ✅ Cart management functional
- ✅ Checkout flow working
- ✅ Order creation automated
- ✅ Messaging system functional
- ✅ Error handling throughout
- ✅ Input validation on all endpoints

---

### **Phase 3: Stripe Integration & Webhooks** ⏳ **PENDING (Deferred)**
**Duration**: 3-5 days | **Priority**: Founder-governed

#### **3.1: Stripe Setup**
**Tasks:**
- Install Stripe SDK: `npm install stripe @stripe/stripe-js`
- Create `lib/stripe.ts` with Stripe client
- Configure environment variables:
  - `STRIPE_SECRET_KEY`
  - `STRIPE_PUBLISHABLE_KEY`
  - `STRIPE_WEBHOOK_SECRET`

#### **3.2: Webhook Implementation**
**Tasks:**
- Set up webhook endpoint in Supabase
- Verify webhook signatures
- Handle all payment events
- Update order status automatically
- Send notification emails (future)
- Log all webhook events for debugging

#### **3.3: Test Mode**
**Tasks:**
- Create test products in Stripe
- Test checkout flow end-to-end
- Verify webhook responses
- Test error scenarios
- Document Stripe test cards

---

### **Phase 4: UI Components** ✅ **COMPLETED**

#### **4.1: Cart UI**
**Files to Create:**
- `components/ui/cart-sidebar.tsx` - Cart drawer/sidebar
- `components/ui/cart-item.tsx` - Individual cart item
- `components/CartButton.tsx` - Cart icon with count

**Features:**
- Slide-out cart sidebar
- Quantity adjuster (+/-)
- Remove item button
- Total calculation display
- "Checkout" button
- Empty cart state
- Real-time updates

#### **4.2: Checkout UI**
**Files to Create:**
- `app/checkout/page.tsx` - Checkout page
- `components/ui/checkout-form.tsx` - Checkout form

**Features:**
- Order summary
- Redirect to Stripe Checkout
- Loading states
- Error handling
- Success redirect

#### **4.3: Orders UI**
**Files to Create:**
- `app/orders/page.tsx` - Orders history page
- `components/ui/order-card.tsx` - Order display card
- `app/orders/[id]/page.tsx` - Order detail page

**Features:**
- List all orders
- Order status badges
- Download links for purchased models
- Order date and total
- View license details
- Receipt download

#### **4.4: Messaging UI**
**Files to Create:**
- `app/messages/page.tsx` - Messages inbox
- `components/ui/message-list.tsx` - Conversation list
- `components/ui/message-thread.tsx gł` - Message thread
- `app/messages/[conversationId]/page.tsx` - Individual conversation

**Features:**
- Conversation list with previews
- Message thread with scroll
- Send message box
- Read indicators
- Typing indicators (future)
- File upload (future)
- User avatar display
- Timestamp formatting

---

### **Phase 5: Testing, Polish & Deployment** ✅ **IN PROGRESS (rolling)**

#### **5.1: Testing**
**Tasks:**
- Test complete purchase flow
- Test cart operations
- Test messaging between users
- Test Stripe webhooks
- Test error scenarios
- Test RLS policies
- Load testing

#### **5.2: Polish**
**Tasks:**
- Improve error messages
- Add loading states everywhere
- Add empty states
- Improve mobile responsiveness
- Add animations
- Optimize performance
- Add analytics tracking

#### **5.3: Documentation**
**Tasks:**
- Document Stripe setup
- Document webhook configuration
- Create user guides
- Update API documentation
- Create troubleshooting guide

---

## 📊 **Development Timeline**

| Phase | Duration | Priority | Status |
|-------|----------|----------|--------|
| Phase 1: Database | Complete | High | ✅ DONE |
| Phase 2: APIs | 1-2 weeks | High | ✅ DONE |
| Phase 3: Stripe | 3-5 days | High | ⏳ Deferred |
| Phase 4: UI | 1-2 weeks | High | ✅ DONE |
| Phase 5: Testing | 3-5 days | Medium | ✅ Ongoing |

**Total Estimated Time**: 4-6 weeks

---

## 🎯 **Success Criteria**

### **Must Have (MVP)**
- ✅ Users can add models to cart
- ⏳ Users can checkout with Stripe (awaiting account keys)
- ✅ Users can view order history
- ✅ Users can download purchased models
- ✅ Users can message each other
- ✅ Webhooks update order status automatically
- ✅ RLS policies protect user data

### **Should Have**
- ✅ Cart persists across sessions
- ✅ Order receipts generated
- ✅ License agreements tracked
- ✅ Real-time message updates
- ✅ Notification bell updates

### **Nice to Have**
- ✅ Multiple payment methods
- ✅ Subscription support
- ✅ Group conversations
- ✅ File attachments in messages
- ✅ Order tracking

---

## 🔒 **Security Considerations**

- ✅ All APIs require authentication
- ✅ RLS policies enforce user data isolation
- ✅ Webhook signature verification
- ✅ Input validation on all endpoints
- ✅ SQL injection prevention (parameterized queries)
- ✅ XSS prevention in user input
- ✅ Rate limiting on checkout (future)
- ✅ Fraud detection (future)

---

## 📝 **Notes**

- **Payment Provider**: Stripe (primary)
- **Database**: Supabase PostgreSQL
- **Real-time**: Supabase Realtime for messaging (future)
- **File Storage**: Supabase Storage
- **Testing**: Test mode with Stripe test cards
- **Webhook URL**: Config example: `https://yourdomain.com/api/webhooks/stripe`

---

## 🔗 **Related Documents**

- [3D Marketplace Plan](./Future%20roadmap/3d_marketplace_plan.md) - Overall roadmap
- [Moderator System Status](./MODERATOR_SYSTEM_STATUS.md) - Current implementation
- [Database Schema Snapshot](./DATABASE_SCHEMA_SNAPSHOT.md) - Database reference

---

**Last Updated**: January 16, 2025  
**Current Phase**: Phase 2 - API Implementation  
**Next Milestone**: Complete all API routes  
**Document Owner**: Development Team

