/**
 * Release smoke tests: high-risk contracts without full E2E.
 * Run: npm run test:smoke
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { isAllowAdminMaintenance, isAllowDevTestRoutes } from "@/lib/env/flags";
import { guardAdminMaintenanceOrNull } from "@/lib/routeGuards";
import {
  toOrderContract,
  type OrderContract,
  type OrderItemContract,
} from "@/lib/api/orderContract";
import { signedStorageUrlMatchesProject } from "@/lib/storageSignedUrlHost";
import {
  isBuyerPurchasedState,
  parseOrdersListBody,
  userHasPurchasedModelInOrders,
  ORDER_STATUS_COMPLETED,
} from "@/lib/purchaseState";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("smoke: route exposure flags", () => {
  it("allows dev/test routes when not in production", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(isAllowDevTestRoutes()).toBe(true);
  });

  it("blocks dev/test routes in production without ALLOW_DEV_TEST_ROUTES", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLOW_DEV_TEST_ROUTES", "");
    expect(isAllowDevTestRoutes()).toBe(false);
  });

  it("allows dev/test routes in production when flag is true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLOW_DEV_TEST_ROUTES", "true");
    expect(isAllowDevTestRoutes()).toBe(true);
  });

  it("blocks admin maintenance in production without flag", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLOW_ADMIN_MAINTENANCE", "");
    expect(isAllowAdminMaintenance()).toBe(false);
    const blocked = guardAdminMaintenanceOrNull();
    expect(blocked).not.toBeNull();
    expect(blocked?.status).toBe(403);
  });

  it("allows admin maintenance in production when flag is true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLOW_ADMIN_MAINTENANCE", "true");
    expect(isAllowAdminMaintenance()).toBe(true);
    expect(guardAdminMaintenanceOrNull()).toBeNull();
  });
});

describe("smoke: purchase state (buyer entitlement)", () => {
  const modelId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

  it("guards owner vs buyer purchase UI", () => {
    const uid = "user-same";
    const orders: OrderContract[] = [
      {
        id: "o1",
        user_id: uid,
        status: ORDER_STATUS_COMPLETED,
        currency: "USD",
        total_amount_cents: 100,
        total_amount: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        order_items: [
          {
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
          },
        ],
      },
    ];
    expect(
      isBuyerPurchasedState({
        userId: uid,
        modelOwnerId: uid,
        orders,
        modelId,
      })
    ).toBe(false);
    expect(
      isBuyerPurchasedState({
        userId: "buyer",
        modelOwnerId: "seller",
        orders,
        modelId,
      })
    ).toBe(true);
  });

  it("parseOrdersListBody rejects invalid API shapes", () => {
    expect(parseOrdersListBody({ orders: [] })).toEqual([]);
    expect(parseOrdersListBody({})).toBe(null);
    expect(parseOrdersListBody(null)).toBe(null);
  });

  it("userHasPurchasedModelInOrders respects completed status", () => {
    const orders: OrderContract[] = [
      {
        id: "o1",
        user_id: "u1",
        status: "pending",
        currency: "USD",
        total_amount_cents: 100,
        total_amount: 1,
        created_at: "",
        updated_at: "",
        order_items: [
          {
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
          },
        ],
      },
    ];
    expect(userHasPurchasedModelInOrders(orders, modelId)).toBe(false);
  });
});

describe("smoke: order detail contract mapping", () => {
  const item: OrderItemContract = {
    id: "oi1",
    order_id: "o1",
    model_id: "m1",
    model_title: "Model",
    quantity: 1,
    price_cents: 999,
    subtotal_cents: 999,
    unit_price: 9.99,
    line_total: 9.99,
    model: null,
  };

  it("toOrderContract preserves items and totals", () => {
    const o = toOrderContract(
      {
        id: "o1",
        user_id: "u1",
        status: "completed",
        currency: "USD",
        total_amount_cents: 999,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
      [item]
    );
    expect(o.order_items).toHaveLength(1);
    expect(o.order_items[0].model_id).toBe("m1");
    expect(o.total_amount_cents).toBe(999);
    expect(o.status).toBe("completed");
  });
});

describe("smoke: storage signed URL host (download redirect guard)", () => {
  it("accepts URLs on the Supabase project host", () => {
    const project = "https://abc.supabase.co";
    const signed =
      "https://abc.supabase.co/storage/v1/object/sign/models/x/a.glb?token=x";
    expect(signedStorageUrlMatchesProject(signed, project)).toBe(true);
  });

  it("rejects mismatched host (open redirect)", () => {
    expect(
      signedStorageUrlMatchesProject(
        "https://evil.example/file",
        "https://abc.supabase.co"
      )
    ).toBe(false);
  });
});
