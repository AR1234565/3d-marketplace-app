import { describe, it, expect } from "vitest";
import type { OrderContract } from "@/lib/api/orderContract";
import {
  normalizeId,
  userHasPurchasedModelInOrders,
  isBuyerPurchasedState,
  parseOrdersListBody,
  ORDER_STATUS_COMPLETED,
} from "./purchaseState";

function order(overrides: Partial<OrderContract> & Pick<OrderContract, "id">): OrderContract {
  return {
    user_id: "u1",
    status: ORDER_STATUS_COMPLETED,
    currency: "USD",
    total_amount_cents: 100,
    total_amount: 1,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    order_items: [],
    ...overrides,
  };
}

function item(modelId: string) {
  return {
    id: "oi1",
    order_id: "o1",
    model_id: modelId,
    model_title: "T",
    quantity: 1,
    price_cents: 100,
    subtotal_cents: 100,
    unit_price: 1,
    line_total: 1,
    model: null,
  };
}

describe("purchaseState", () => {
  it("normalizeId trims and lowercases", () => {
    expect(normalizeId("  ABC  ")).toBe("abc");
  });

  it("detects purchase only for completed orders with matching model_id", () => {
    const modelId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const orders: OrderContract[] = [
      order({
        id: "o1",
        order_items: [item(modelId)],
      }),
    ];
    expect(userHasPurchasedModelInOrders(orders, modelId)).toBe(true);
    expect(userHasPurchasedModelInOrders(orders, "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb")).toBe(false);
  });

  it("ignores non-completed orders", () => {
    const modelId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const orders: OrderContract[] = [
      order({
        id: "o1",
        status: "pending",
        order_items: [item(modelId)],
      }),
    ];
    expect(userHasPurchasedModelInOrders(orders, modelId)).toBe(false);
  });

  it("isBuyerPurchasedState is false for listing owner", () => {
    const uid = "user-1";
    const mid = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const orders: OrderContract[] = [
      order({ id: "o1", order_items: [item(mid)] }),
    ];
    expect(
      isBuyerPurchasedState({
        userId: uid,
        modelOwnerId: uid,
        orders,
        modelId: mid,
      })
    ).toBe(false);
  });

  it("isBuyerPurchasedState is true for non-owner with completed line", () => {
    const mid = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const orders: OrderContract[] = [
      order({ id: "o1", order_items: [item(mid)] }),
    ];
    expect(
      isBuyerPurchasedState({
        userId: "buyer-1",
        modelOwnerId: "seller-1",
        orders,
        modelId: mid,
      })
    ).toBe(true);
  });

  it("parseOrdersListBody accepts valid list response", () => {
    expect(parseOrdersListBody({ orders: [] })).toEqual([]);
    expect(parseOrdersListBody(null)).toBe(null);
    expect(parseOrdersListBody({})).toBe(null);
  });
});
