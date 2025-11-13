-- ==============================================
-- Phase 3: Commerce & Messaging System Setup
-- Complete Database Schema for E-Commerce and Messaging
-- Created: January 16, 2025
-- ==============================================
-- This script creates all tables, indexes, and RLS policies
-- for the marketplace commerce and messaging features
-- ==============================================

BEGIN;

-- ==============================================
-- PART A: COMMERCE SYSTEM (Cart, Checkout, Orders, Payments)
-- ==============================================

-- 1. CARTS TABLE
-- Stores user shopping carts
CREATE TABLE IF NOT EXISTS public.carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_cart UNIQUE (user_id)
);

-- 2. CART ITEMS TABLE
-- Stores items in a user's cart
CREATE TABLE IF NOT EXISTS public.cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id UUID NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_cart_model UNIQUE (cart_id, model_id)
);

-- 3. ORDERS TABLE
-- Stores completed orders
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded')),
    total_amount_cents BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    stripe_checkout_session_id TEXT,
    stripe_payment_intent_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata for order tracking
    metadata JSONB DEFAULT '{}'
);

-- 4. ORDER ITEMS TABLE
-- Stores individual items in an order
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE RESTRICT,
    model_title TEXT NOT NULL,
    price_cents BIGINT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    subtotal_cents BIGINT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. PAYMENTS TABLE
-- Stores payment records and Stripe transactions
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    amount_cents BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    
    -- Stripe fields
    stripe_payment_intent_id TEXT UNIQUE,
    stripe_charge_id TEXT,
    stripe_currency TEXT,
    
    -- Payment status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled', 'refunded')),
    
    -- Payment method
    payment_method TEXT,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    succeeded_at TIMESTAMP WITH TIME ZONE,
    failed_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    failure_reason TEXT,
    metadata JSONB DEFAULT '{}'
);

-- 6. LICENSE AGREEMENTS TABLE
-- Tracks licensing for purchased models
CREATE TABLE IF NOT EXISTS public.license_agreements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id UUID NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    model_id UUID NOT NULL REFERENCES public.models(id) ON DELETE CASCADE,
    
    -- License type and terms
    license_type TEXT NOT NULL CHECK (license_type IN ('personal', 'commercial', 'educational', 'custom')),
    license_terms TEXT,
    usage_rights JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE,
    
    -- Activation
    is_active BOOLEAN DEFAULT TRUE
);

-- 7. SELLER ACCOUNTS TABLE (for future Stripe Connect)
-- Stores creator payment accounts
CREATE TABLE IF NOT EXISTS public.seller_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
    
    -- Stripe Connect fields
    stripe_account_id TEXT UNIQUE,
    stripe_express_account_id TEXT,
    stripe_account_status TEXT CHECK (stripe_account_status IN ('pending', 'active', 'restricted', 'rejected')),
    
    -- Business info
    business_type TEXT,
    business_name TEXT,
    tax_id TEXT,
    
    -- Payout settings
    default_currency TEXT DEFAULT 'USD',
    payout_schedule TEXT DEFAULT 'manual' CHECK (payout_schedule IN ('manual', 'daily', 'weekly', 'monthly')),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    verified_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    metadata JSONB DEFAULT '{}'
);

-- 8. PAYOUTS TABLE (for future Stripe Connect)
-- Tracks creator payouts
CREATE TABLE IF NOT EXISTS public.payouts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_account_id UUID NOT NULL REFERENCES public.seller_accounts(id) ON DELETE CASCADE,
    
    -- Amount details
    amount_cents BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    
    -- Stripe payout reference
    stripe_payout_id TEXT UNIQUE,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    failed_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    failure_reason TEXT,
    metadata JSONB DEFAULT '{}'
);

-- 9. TRANSACTIONS TABLE
-- Tracks all financial transactions
CREATE TABLE IF NOT EXISTS public.transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Related entities
    order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
    seller_account_id UUID REFERENCES public.seller_accounts(id) ON DELETE SET NULL,
    buyer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    seller_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    
    -- Transaction details
    transaction_type TEXT NOT NULL CHECK (transaction_type IN ('sale', 'payout', 'refund', 'fee', 'adjustment')),
    amount_cents BIGINT NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    
    -- Stripe references
    stripe_transaction_id TEXT,
    
    -- Status
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    failed_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    description TEXT,
    metadata JSONB DEFAULT '{}'
);

-- ==============================================
-- PART B: MESSAGING SYSTEM (Conversations, Messages)
-- ==============================================

-- 10. CONVERSATIONS TABLE
-- Stores conversation threads between users
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_type TEXT NOT NULL DEFAULT 'direct' CHECK (conversation_type IN ('direct', 'group', 'support')),
    
    -- For direct messages: user1_id and user2_id
    -- For group messages: use conversation_participants
    user1_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    user2_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    
    -- Conversation metadata
    subject TEXT,
    is_read BOOLEAN DEFAULT FALSE,
    last_message_at TIMESTAMP WITH TIME ZONE,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Constraints
    CONSTRAINT direct_conversation_check CHECK (
        (conversation_type = 'direct' AND user1_id IS NOT NULL AND user2_id IS NOT NULL)
        OR (conversation_type IN ('group', 'support'))
    )
);

-- 11. CONVERSATION PARTICIPANTS TABLE
-- Maps users to conversations (for group conversations)
CREATE TABLE IF NOT EXISTS public.conversation_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    
    -- Participation metadata
    joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    left_at TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Last seen
    last_read_at TIMESTAMP WITH TIME ZONE,
    
    -- Notifications
    notifications_enabled BOOLEAN DEFAULT TRUE,
    
    CONSTRAINT unique_participant UNIQUE (conversation_id, user_id)
);

-- 12. MESSAGES TABLE
-- Stores individual messages
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    
    -- Message content
    content TEXT NOT NULL,
    message_type TEXT NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'image', 'file', 'system')),
    
    -- File attachments
    attachment_url TEXT,
    attachment_type TEXT,
    attachment_size INTEGER,
    
    -- Status
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP WITH TIME ZONE,
    
    -- Reply to another message (for threading)
    reply_to_message_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Metadata
    metadata JSONB DEFAULT '{}',
    
    -- Constraints
    CONSTRAINT message_content_check CHECK (
        content IS NOT NULL AND LENGTH(TRIM(content)) > 0
        OR attachment_url IS NOT NULL
    )
);

-- ==============================================
-- PART C: INDEXES FOR PERFORMANCE
-- ==============================================

-- Commerce Indexes
CREATE INDEX IF NOT EXISTS idx_carts_user_id ON public.carts(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON public.cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_model_id ON public.cart_items(model_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_model_id ON public.order_items(model_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_stripe_payment_intent_id ON public.payments(stripe_payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_license_agreements_user_id ON public.license_agreements(user_id);
CREATE INDEX IF NOT EXISTS idx_license_agreements_model_id ON public.license_agreements(model_id);
CREATE INDEX IF NOT EXISTS idx_license_agreements_order_item_id ON public.license_agreements(order_item_id);
CREATE INDEX IF NOT EXISTS idx_seller_accounts_user_id ON public.seller_accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_seller_accounts_stripe_account_id ON public.seller_accounts(stripe_account_id);
CREATE INDEX IF NOT EXISTS idx_payouts_seller_account_id ON public.payouts(seller_account_id);
CREATE INDEX IF NOT EXISTS idx_payouts_status ON public.payouts(status);
CREATE INDEX IF NOT EXISTS idx_transactions_order_id ON public.transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_seller_account_id ON public.transactions(seller_account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_buyer_id ON public.transactions(buyer_id);

-- Messaging Indexes
CREATE INDEX IF NOT EXISTS idx_conversations_user1_id ON public.conversations(user1_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user2_id ON public.conversations(user2_id);
CREATE INDEX IF NOT EXISTS idx_conversations_last_message_at ON public.conversations(last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_conversation_id ON public.conversation_participants(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_user_id ON public.conversation_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_is_active ON public.conversation_participants(is_active);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_id ON public.messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON public.messages(is_read);
CREATE INDEX IF NOT EXISTS idx_messages_reply_to ON public.messages(reply_to_message_id);

-- ==============================================
-- PART D: TRIGGERS
-- ==============================================

-- Trigger to update cart updated_at
CREATE OR REPLACE FUNCTION update_cart_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.carts SET updated_at = NOW() WHERE id = NEW.cart_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cart_items_updated_at
AFTER INSERT OR UPDATE ON public.cart_items
FOR EACH ROW EXECUTE FUNCTION update_cart_updated_at();

-- Trigger to update conversation last_message_at
CREATE OR REPLACE FUNCTION update_conversation_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.conversations 
    SET last_message_at = NOW(), updated_at = NOW() 
    WHERE id = NEW.conversation_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER messages_conversation_update
AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION update_conversation_timestamp();

-- Trigger to mark conversation as unread when new message arrives
CREATE OR REPLACE FUNCTION mark_conversation_unread()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.conversations 
    SET is_read = FALSE 
    WHERE id = NEW.conversation_id;
    
    -- Update participant last_read_at for others
    UPDATE public.conversation_participants
    SET last_read_at = NOW()
    WHERE conversation_id = NEW.conversation_id 
    AND user_id = NEW.sender_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER messages_mark_unread
AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION mark_conversation_unread();

-- ==============================================
-- PART E: RLS POLICIES - COMMERCE
-- ==============================================

-- CARTS
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own cart"
    ON public.carts FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own cart"
    ON public.carts FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own cart"
    ON public.carts FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own cart"
    ON public.carts FOR DELETE
    USING (auth.uid() = user_id);

-- CART ITEMS
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own cart items"
    ON public.cart_items FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.carts 
        WHERE carts.id = cart_items.cart_id 
        AND carts.user_id = auth.uid()
    ));

CREATE POLICY "Users can insert their own cart items"
    ON public.cart_items FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.carts 
        WHERE carts.id = cart_items.cart_id 
        AND carts.user_id = auth.uid()
    ));

CREATE POLICY "Users can update their own cart items"
    ON public.cart_items FOR UPDATE
    USING (EXISTS (
        SELECT 1 FROM public.carts 
        WHERE carts.id = cart_items.cart_id 
        AND carts.user_id = auth.uid()
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.carts 
        WHERE carts.id = cart_items.cart_id 
        AND carts.user_id = auth.uid()
    ));

CREATE POLICY "Users can delete their own cart items"
    ON public.cart_items FOR DELETE
    USING (EXISTS (
        SELECT 1 FROM public.carts 
        WHERE carts.id = cart_items.cart_id 
        AND carts.user_id = auth.uid()
    ));

-- ORDERS
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own orders"
    ON public.orders FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "System can create orders for users"
    ON public.orders FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pending orders"
    ON public.orders FOR UPDATE
    USING (auth.uid() = user_id AND status = 'pending');

-- ORDER ITEMS
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view items from their orders"
    ON public.order_items FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.orders 
        WHERE orders.id = order_items.order_id 
        AND orders.user_id = auth.uid()
    ));

CREATE POLICY "System can create order items"
    ON public.order_items FOR INSERT
    WITH CHECK (EXISTS (
        SELECT 1 FROM public.orders 
        WHERE orders.id = order_items.order_id 
        AND orders.user_id = auth.uid()
    ));

-- PAYMENTS
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own payments"
    ON public.payments FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "System can create payments for users"
    ON public.payments FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own pending payments"
    ON public.payments FOR UPDATE
    USING (auth.uid() = user_id AND status = 'pending');

-- LICENSE AGREEMENTS
ALTER TABLE public.license_agreements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own licenses"
    ON public.license_agreements FOR SELECT
    USING (auth.uid() = user_id);

-- SELLER ACCOUNTS
ALTER TABLE public.seller_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own seller account"
    ON public.seller_accounts FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own seller account"
    ON public.seller_accounts FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own seller account"
    ON public.seller_accounts FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- PAYOUTS
ALTER TABLE public.payouts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view payouts from their seller account"
    ON public.payouts FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.seller_accounts 
        WHERE seller_accounts.id = payouts.seller_account_id 
        AND seller_accounts.user_id = auth.uid()
    ));

-- TRANSACTIONS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own transactions"
    ON public.transactions FOR SELECT
    USING (auth.uid() = buyer_id OR auth.uid() = seller_id);

-- ==============================================
-- PART F: RLS POLICIES - MESSAGING
-- ==============================================

-- CONVERSATIONS
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own conversations"
    ON public.conversations FOR SELECT
    USING (
        auth.uid() = user1_id 
        OR auth.uid() = user2_id 
        OR EXISTS (
            SELECT 1 FROM public.conversation_participants
            WHERE conversation_participants.conversation_id = conversations.id
            AND conversation_participants.user_id = auth.uid()
            AND conversation_participants.is_active = TRUE
        )
    );

CREATE POLICY "Users can create conversations"
    ON public.conversations FOR INSERT
    WITH CHECK (auth.uid() = user1_id OR auth.uid() = user2_id);

CREATE POLICY "Users can update their own conversations"
    ON public.conversations FOR UPDATE
    USING (
        auth.uid() = user1_id 
        OR auth.uid() = user2_id
        OR EXISTS (
            SELECT 1 FROM public.conversation_participants
            WHERE conversation_participants.conversation_id = conversations.id
            AND conversation_participants.user_id = auth.uid()
            AND conversation_participants.is_active = TRUE
        )
    );

-- CONVERSATION PARTICIPANTS
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view participants in their conversations"
    ON public.conversation_participants FOR SELECT
    USING (
        auth.uid() = user_id
        OR EXISTS (
            SELECT 1 FROM public.conversations
            WHERE conversations.id = conversation_participants.conversation_id
            AND (
                conversations.user1_id = auth.uid() 
                OR conversations.user2_id = auth.uid()
            )
        )
    );

CREATE POLICY "Users can add participants to their conversations"
    ON public.conversation_participants FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.conversations
            WHERE conversations.id = conversation_participants.conversation_id
            AND (
                conversations.user1_id = auth.uid() 
                OR conversations.user2_id = auth.uid()
            )
        )
    );

-- MESSAGES
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their conversations"
    ON public.messages FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.conversations
            WHERE conversations.id = messages.conversation_id
            AND (
                conversations.user1_id = auth.uid() 
                OR conversations.user2_id = auth.uid()
                OR EXISTS (
                    SELECT 1 FROM public.conversation_participants
                    WHERE conversation_participants.conversation_id = conversations.id
                    AND conversation_participants.user_id = auth.uid()
                    AND conversation_participants.is_active = TRUE
                )
            )
        )
    );

CREATE POLICY "Users can send messages"
    ON public.messages FOR INSERT
    WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update their own messages"
    ON public.messages FOR UPDATE
    USING (auth.uid() = sender_id)
    WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can delete their own messages"
    ON public.messages FOR DELETE
    USING (auth.uid() = sender_id);

COMMIT;

-- ==============================================
-- SUMMARY
-- ==============================================
-- Commerce Tables Created: 9
--   - carts, cart_items
--   - orders, order_items
--   - payments
--   - license_agreements
--   - seller_accounts, payouts
--   - transactions
--
-- Messaging Tables Created: 3
--   - conversations
--   - conversation_participants
--   - messages
--
-- Indexes Created: 30+
-- Triggers Created: 3
-- RLS Policies Created: 20+
--
-- Total Tables Added: 12
-- Ready for: Stripe integration, messaging UI, checkout flow
-- ==============================================

