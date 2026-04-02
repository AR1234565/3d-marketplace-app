# Purchase state (product page)

Buyer purchase detection is implemented in `lib/purchaseState.ts` and used by `app/marketplace/product/[id]/page.tsx`.

## Rules

1. **Data source**: `GET /api/orders` only (`OrderContract[]` with `order_items`).
2. **Qualifying purchase**: `order.status === 'completed'` (see Stripe webhook) and a line item whose `model_id` matches the product (after `normalizeId`).
3. **Owners**: If `user.id === model.owner_id`, the user is **not** treated as a buyer purchaser for UI (no “purchased buyer” path); they use creator/owner affordances.
4. **Failed / malformed API responses**: Purchase flag is cleared (`false`).

## Regression tests

```bash
npm run test:purchase
```

This runs `lib/purchaseState.test.ts` (Vitest).
