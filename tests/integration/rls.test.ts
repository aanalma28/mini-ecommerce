import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  cleanupRun,
  createTestCartEvent,
  createTestOrder,
  createTestProduct,
  createTestSeller,
  makeRunId,
  type TestSeller,
} from "./helpers/fixtures";
import { closePgClient, getPgClient, getServiceClient } from "./helpers/clients";
import { integrationEnabled } from "./setup";

const describeDb = integrationEnabled ? describe : describe.skip;

type Claims = {
  sub: string;
  role: "authenticated";
  app_metadata: { role: "seller" | "superadmin"; store_id?: string };
};

async function withRole<T>(
  role: "anon" | "authenticated",
  claims: Claims | Record<string, never>,
  fn: (client: Awaited<ReturnType<typeof getPgClient>>) => Promise<T>,
): Promise<T> {
  const client = await getPgClient();
  await client.query("begin");

  try {
    await client.query(`set local role ${role}`);
    await client.query("select set_config('request.jwt.claims', $1, true)", [
      JSON.stringify(claims),
    ]);
    return await fn(client);
  } finally {
    await client.query("rollback");
  }
}

describeDb("RLS tenant isolation", () => {
  const runId = makeRunId();
  let sellerA: TestSeller;
  let sellerB: TestSeller;
  let superadminId: string;
  let orderAId: string;
  let orderBId: string;
  let draftProductBId: string;

  beforeAll(async () => {
    sellerA = await createTestSeller(runId, "rls-a");
    sellerB = await createTestSeller(runId, "rls-b");

    const productA = await createTestProduct(sellerA.storeId, {
      name: "RLS Produk A",
      slug: `${runId}-rls-produk-a`,
    });
    const productB = await createTestProduct(sellerB.storeId, {
      name: "RLS Produk B",
      slug: `${runId}-rls-produk-b`,
    });
    const draftB = await createTestProduct(sellerB.storeId, {
      name: "RLS Draft B",
      slug: `${runId}-rls-draft-b`,
      status: "draft",
    });
    draftProductBId = draftB.id;

    const orderA = await createTestOrder(sellerA.storeId, productA);
    const orderB = await createTestOrder(sellerB.storeId, productB);
    orderAId = orderA.id;
    orderBId = orderB.id;

    await createTestCartEvent(sellerA.storeId, productA.id);
    await createTestCartEvent(sellerB.storeId, productB.id);

    const { data: superadmin, error } = await getServiceClient()
      .from("admins")
      .select("id")
      .eq("role", "superadmin")
      .limit(1)
      .single();

    if (error || !superadmin) {
      throw new Error("Superadmin seed tidak ditemukan.");
    }

    superadminId = superadmin.id;
  });

  afterAll(async () => {
    await cleanupRun(runId);
    await closePgClient();
  });

  it("seller A hanya melihat order dan cart event miliknya", async () => {
    const result = await withRole(
      "authenticated",
      {
        sub: sellerA.adminId,
        role: "authenticated",
        app_metadata: { role: "seller", store_id: sellerA.storeId },
      },
      async (client) => {
        const orders = await client.query("select count(*)::int as c from public.orders");
        const events = await client.query("select count(*)::int as c from public.cart_events");
        const foreignOrder = await client.query(
          "select count(*)::int as c from public.orders where id = $1",
          [orderBId],
        );

        return {
          orders: Number(orders.rows[0].c),
          events: Number(events.rows[0].c),
          foreignOrder: Number(foreignOrder.rows[0].c),
        };
      },
    );

    expect(result.orders).toBe(1);
    expect(result.events).toBe(1);
    expect(result.foreignOrder).toBe(0);

    const ownOrder = await withRole(
      "authenticated",
      {
        sub: sellerA.adminId,
        role: "authenticated",
        app_metadata: { role: "seller", store_id: sellerA.storeId },
      },
      async (client) =>
        client.query("select count(*)::int as c from public.orders where id = $1", [orderAId]),
    );
    expect(Number(ownOrder.rows[0].c)).toBe(1);
  });

  it("seller B hanya melihat order dan cart event miliknya", async () => {
    const result = await withRole(
      "authenticated",
      {
        sub: sellerB.adminId,
        role: "authenticated",
        app_metadata: { role: "seller", store_id: sellerB.storeId },
      },
      async (client) => {
        const orders = await client.query("select count(*)::int as c from public.orders");
        const events = await client.query("select count(*)::int as c from public.cart_events");

        return {
          orders: Number(orders.rows[0].c),
          events: Number(events.rows[0].c),
        };
      },
    );

    expect(result.orders).toBe(1);
    expect(result.events).toBe(1);
  });

  it("seller tidak melihat draft produk toko lain", async () => {
    const seller = await withRole(
      "authenticated",
      {
        sub: sellerA.adminId,
        role: "authenticated",
        app_metadata: { role: "seller", store_id: sellerA.storeId },
      },
      async (client) =>
        client.query("select count(*)::int as c from public.products where id = $1", [
          draftProductBId,
        ]),
    );

    const owner = await withRole(
      "authenticated",
      {
        sub: sellerB.adminId,
        role: "authenticated",
        app_metadata: { role: "seller", store_id: sellerB.storeId },
      },
      async (client) =>
        client.query("select count(*)::int as c from public.products where id = $1", [
          draftProductBId,
        ]),
    );

    expect(Number(seller.rows[0].c)).toBe(0);
    expect(Number(owner.rows[0].c)).toBe(1);
  });

  it("superadmin melihat semua order", async () => {
    const result = await withRole(
      "authenticated",
      {
        sub: superadminId,
        role: "authenticated",
        app_metadata: { role: "superadmin" },
      },
      async (client) => client.query("select count(*)::int as c from public.orders"),
    );

    expect(Number(result.rows[0].c)).toBe(2);
  });

  it("anon tidak melihat order dan hanya melihat produk aktif", async () => {
    const result = await withRole("anon", {}, async (client) => {
      const orders = await client.query("select count(*)::int as c from public.orders");
      const draft = await client.query(
        "select count(*)::int as c from public.products where id = $1",
        [draftProductBId],
      );
      const active = await client.query(
        "select count(*)::int as c from public.products where store_id in ($1,$2) and status = 'active'",
        [sellerA.storeId, sellerB.storeId],
      );

      return {
        orders: Number(orders.rows[0].c),
        draft: Number(draft.rows[0].c),
        active: Number(active.rows[0].c),
      };
    });

    expect(result.orders).toBe(0);
    expect(result.draft).toBe(0);
    expect(result.active).toBe(2);
  });

  it("suspend toko menyembunyikan produk dari publik", async () => {
    const { error } = await getServiceClient().rpc("set_store_status", {
      p_store_id: sellerB.storeId,
      p_status: "suspended",
      p_actor: superadminId,
    });

    expect(error).toBeNull();

    const result = await withRole("anon", {}, async (client) =>
      client.query("select count(*)::int as c from public.products where store_id = $1", [
        sellerB.storeId,
      ]),
    );

    expect(Number(result.rows[0].c)).toBe(0);
  });
});
