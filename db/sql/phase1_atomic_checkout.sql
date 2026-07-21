-- Phase 1: atomic, idempotent checkout completion.
--
-- Problem: app/api/webhooks/stripe/route.ts previously did 5 separate sequential
-- inserts (order, order_items, payment, license_agreements, cart clear). A failure
-- partway through left a customer paid with a broken/partial order, and Stripe's
-- automatic webhook retries could double-insert the same order.
--
-- Fix: one Postgres function. A function body runs as an implicit transaction, so
-- any failing statement rolls back everything else in the same call. Idempotency is
-- enforced with a unique constraint on stripe_checkout_session_id + ON CONFLICT.

-- 1. Idempotency key: a given Stripe checkout session must map to at most one order.
--    NULLs remain unrestricted (Postgres treats NULL <> NULL for uniqueness), so this
--    is safe alongside any existing rows that predate this constraint.
alter table public.orders
  add constraint orders_stripe_checkout_session_id_key unique (stripe_checkout_session_id);

-- 2. Atomic checkout completion.
create or replace function public.complete_stripe_checkout(
  p_user_id uuid,
  p_cart_id uuid,
  p_session_id text,
  p_payment_intent_id text,
  p_customer_email text,
  p_items jsonb -- array of {model_id, model_title, price_cents, quantity}
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_already_existed boolean := false;
  v_total_cents bigint;
  v_order_items jsonb;
begin
  -- Idempotent fast path: Stripe already delivered this session once.
  select id into v_order_id
  from public.orders
  where stripe_checkout_session_id = p_session_id;

  if v_order_id is not null then
    v_already_existed := true;
  else
    select coalesce(sum((item->>'price_cents')::bigint * (item->>'quantity')::int), 0)
      into v_total_cents
    from jsonb_array_elements(p_items) as item;

    insert into public.orders (
      user_id, status, total_amount_cents, currency,
      stripe_checkout_session_id, stripe_payment_intent_id,
      completed_at, metadata
    )
    values (
      p_user_id, 'completed', v_total_cents, 'USD',
      p_session_id, p_payment_intent_id,
      now(), jsonb_build_object('session_id', p_session_id, 'customer_email', p_customer_email)
    )
    on conflict (stripe_checkout_session_id) do nothing
    returning id into v_order_id;

    if v_order_id is null then
      -- Lost a race with a concurrent webhook delivery for the same session.
      select id into v_order_id
      from public.orders
      where stripe_checkout_session_id = p_session_id;
      v_already_existed := true;
    else
      insert into public.order_items (
        order_id, model_id, model_title, price_cents, quantity, subtotal_cents
      )
      select
        v_order_id,
        (item->>'model_id')::uuid,
        item->>'model_title',
        (item->>'price_cents')::bigint,
        (item->>'quantity')::int,
        (item->>'price_cents')::bigint * (item->>'quantity')::int
      from jsonb_array_elements(p_items) as item;

      insert into public.payments (
        order_id, user_id, amount_cents, currency,
        stripe_payment_intent_id, status, succeeded_at, payment_method, metadata
      )
      values (
        v_order_id, p_user_id, v_total_cents, 'USD',
        p_payment_intent_id, 'succeeded', now(), 'card',
        jsonb_build_object('session_id', p_session_id)
      );

      insert into public.license_agreements (order_item_id, user_id, model_id, license_type, is_active)
      select oi.id, p_user_id, oi.model_id, 'personal', true
      from public.order_items oi
      where oi.order_id = v_order_id;

      delete from public.cart_items where cart_id = p_cart_id;
    end if;
  end if;

  select jsonb_agg(jsonb_build_object('id', oi.id, 'model_id', oi.model_id, 'model_title', oi.model_title))
    into v_order_items
  from public.order_items oi
  where oi.order_id = v_order_id;

  return jsonb_build_object(
    'order_id', v_order_id,
    'already_existed', v_already_existed,
    'order_items', coalesce(v_order_items, '[]'::jsonb)
  );
end;
$$;
