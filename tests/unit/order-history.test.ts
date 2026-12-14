import { describe, expect, it } from "vitest";

import { isCheckoutToken, parseOrderHistory } from "@/lib/orders/history";
import { buyerStatusLabel } from "@/lib/orders/status";

const TOKEN_A = "11111111-1111-4111-8111-111111111111";
const TOKEN_B = "22222222-2222-4222-8222-222222222222";

describe("order history (localStorage)", () => {
  it("menolak data rusak, token bukan UUID, dan duplikat", () => {
    const history = parseOrderHistory([
      { checkoutToken: TOKEN_A, createdAt: "2026-12-01T10:00:00Z", orders: [] },
      { checkoutToken: TOKEN_A, createdAt: "2026-12-02T10:00:00Z", orders: [] },
      { checkoutToken: "bukan-token", createdAt: "2026-12-03T10:00:00Z", orders: [] },
      null,
      "sampah",
    ]);

    expect(history.map((entry) => entry.checkoutToken)).toEqual([TOKEN_A]);
    expect(parseOrderHistory({ bukan: "array" })).toEqual([]);
  });

  it("mengurutkan terbaru dulu dan merapikan snapshot", () => {
    const history = parseOrderHistory([
      { checkoutToken: TOKEN_A, createdAt: "2026-12-01T10:00:00Z", orders: [] },
      {
        checkoutToken: TOKEN_B,
        createdAt: "2026-12-05T10:00:00Z",
        orders: [
          { orderNumber: "ME-1", storeName: "Toko Aan", status: "shipped", total: "458000" },
          { storeName: "tanpa nomor" },
        ],
      },
    ]);

    expect(history.map((entry) => entry.checkoutToken)).toEqual([TOKEN_B, TOKEN_A]);
    expect(history[0]?.orders).toHaveLength(1);
    expect(history[0]?.orders[0]).toMatchObject({
      orderNumber: "ME-1",
      total: 458000,
      itemNames: [],
    });
  });

  it("memvalidasi token dan label status", () => {
    expect(isCheckoutToken(TOKEN_A)).toBe(true);
    expect(isCheckoutToken("123")).toBe(false);
    expect(buyerStatusLabel("shipped")).toBe("Dikirim");
    expect(buyerStatusLabel("status-baru")).toBe("status-baru");
  });
});
