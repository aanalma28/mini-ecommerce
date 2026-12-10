import { randomUUID } from "node:crypto";

import { getServiceClient } from "./clients";

import type { OrderWithItems, Product, Store } from "@/types/domain";

export type TestSeller = {
  storeId: string;
  adminId: string;
  email: string;
  slug: string;
};

export function makeRunId(): string {
  const suffix = randomUUID().replace(/-/g, "").slice(0, 8);

  return `itest-${Date.now()}-${suffix}`;
}

async function getSuperadminId(): Promise<string> {
  const supabase = getServiceClient();
  const { data, error } = await supabase
    .from("admins")
    .select("id")
    .eq("role", "superadmin")
    .eq("is_active", true)
    .limit(1)
    .single();

  if (error || !data) {
    throw new Error("Superadmin seed tidak ditemukan.");
  }

  return data.id;
}

export async function createTestSeller(
  runId: string,
  suffix: string,
  approve = true,
): Promise<TestSeller> {
  const supabase = getServiceClient();
  const email = `${runId}-${suffix}@itest.local`;
  const slug = `${runId}-${suffix}`;

  const { data: storeId, error } = await supabase.rpc("register_seller", {
    p_full_name: `Seller ${suffix}`,
    p_email: email,
    p_password_hash: "itest-password-hash",
    p_store_name: `${runId} ${suffix}`,
    p_store_slug: slug,
    p_whatsapp_number: "628111111111",
    p_origin_city_id: "1571",
    p_origin_city: "Jakarta Pusat",
    p_origin_province: "DKI Jakarta",
    p_origin_postal_code: "10110",
    p_origin_address: `Jl. ${runId}`,
  });

  if (error || !storeId) {
    throw new Error(`Gagal membuat test seller: ${error?.message ?? "unknown"}`);
  }

  if (approve) {
    const actorId = await getSuperadminId();
    const { error: statusError } = await supabase.rpc("set_store_status", {
      p_store_id: storeId,
      p_status: "active",
      p_actor: actorId,
    });

    if (statusError) {
      throw new Error(`Gagal approve test seller: ${statusError.message}`);
    }
  }

  const { data: admin, error: adminError } = await supabase
    .from("admins")
    .select("id")
    .eq("email", email)
    .single();

  if (adminError || !admin) {
    throw new Error(`Gagal membaca admin test: ${adminError?.message ?? "unknown"}`);
  }

  return { storeId, adminId: admin.id, email, slug };
}

export async function getTestStore(storeId: string): Promise<Store> {
  const supabase = getServiceClient();
  const { data, error } = await supabase.from("stores").select("*").eq("id", storeId).single();

  if (error || !data) {
    throw new Error(`Gagal membaca store test: ${error?.message ?? "unknown"}`);
  }

  return data;
}

export async function createTestProduct(
  storeId: string,
  overrides: Partial<{
    name: string;
    slug: string;
    price: number;
    stock: number;
    status: "draft" | "active" | "archived";
    isFeatured: boolean;
  }> = {},
): Promise<Product> {
  const supabase = getServiceClient();
  const suffix = randomUUID().slice(0, 8);

  const { data, error } = await supabase
    .from("products")
    .insert({
      store_id: storeId,
      name: overrides.name ?? `Produk ${suffix}`,
      slug: overrides.slug ?? `produk-${suffix}`,
      description: "Produk integration test",
      price: overrides.price ?? 25_000,
      stock: overrides.stock ?? 10,
      weight_grams: 500,
      status: overrides.status ?? "active",
      is_featured: overrides.isFeatured ?? false,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Gagal membuat produk test: ${error?.message ?? "unknown"}`);
  }

  return data;
}

export async function createTestOrder(
  storeId: string,
  product: Product,
  options: { quantity?: number; status?: "whatsapp_sent" | "confirmed" } = {},
): Promise<OrderWithItems> {
  const supabase = getServiceClient();
  const quantity = options.quantity ?? 2;
  const subtotal = product.price * quantity;

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      store_id: storeId,
      checkout_token: randomUUID(),
      customer_name: "Buyer Integration",
      customer_email: `buyer-${randomUUID().slice(0, 8)}@itest.local`,
      customer_phone: "628123456789",
      address_line: "Jl. Integration Test",
      postal_code: "10110",
      village: "Gambir",
      district: "Gambir",
      city: "Jakarta Pusat",
      province: "DKI Jakarta",
      subtotal,
      total: subtotal,
      status: options.status ?? "whatsapp_sent",
    })
    .select("*")
    .single();

  if (error || !order) {
    throw new Error(`Gagal membuat order test: ${error?.message ?? "unknown"}`);
  }

  const { error: itemError } = await supabase.from("order_items").insert({
    order_id: order.id,
    product_id: product.id,
    product_name: product.name,
    product_sku: product.sku,
    unit_price: product.price,
    quantity,
  });

  if (itemError) {
    throw new Error(`Gagal membuat order item test: ${itemError.message}`);
  }

  const { data: fullOrder, error: fullError } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", order.id)
    .single();

  if (fullError || !fullOrder) {
    throw new Error(`Gagal membaca order test: ${fullError?.message ?? "unknown"}`);
  }

  return fullOrder as unknown as OrderWithItems;
}

export async function createTestCartEvent(
  storeId: string,
  productId: string,
  eventType: "add" | "update" | "remove" = "add",
): Promise<void> {
  const supabase = getServiceClient();
  const { error } = await supabase.from("cart_events").insert({
    store_id: storeId,
    session_id: randomUUID(),
    product_id: productId,
    event_type: eventType,
    quantity: 1,
  });

  if (error) {
    throw new Error(`Gagal membuat cart event test: ${error.message}`);
  }
}

export async function createTestPostalCode(runId: string): Promise<void> {
  const supabase = getServiceClient();
  const { error } = await supabase.from("postal_codes").insert({
    postal_code: "99999",
    village: `${runId} Village`,
    district: `${runId} District`,
    city: `${runId} City`,
    province: "DKI Jakarta",
    city_id: "1571",
  });

  if (error) {
    throw new Error(`Gagal membuat postal code test: ${error.message}`);
  }
}

export async function cleanupRun(runId: string): Promise<void> {
  const supabase = getServiceClient();

  const { data: stores, error: storeError } = await supabase
    .from("stores")
    .select("id")
    .like("slug", `${runId}%`);

  if (storeError) {
    console.warn("cleanup stores:", storeError.message);
  }

  const storeIds = (stores ?? []).map((store) => store.id);

  if (storeIds.length > 0) {
    const { error: orderError } = await supabase.from("orders").delete().in("store_id", storeIds);

    if (orderError) {
      console.warn("cleanup orders:", orderError.message);
    }

    const { error: eventError } = await supabase
      .from("cart_events")
      .delete()
      .in("store_id", storeIds);

    if (eventError) {
      console.warn("cleanup cart_events:", eventError.message);
    }

    const { error: deleteStoreError } = await supabase.from("stores").delete().in("id", storeIds);

    if (deleteStoreError) {
      console.warn("cleanup stores delete:", deleteStoreError.message);
    }
  }

  const { error: adminError } = await supabase.from("admins").delete().like("email", `${runId}%`);

  if (adminError) {
    console.warn("cleanup admins:", adminError.message);
  }

  const { error: postalError } = await supabase
    .from("postal_codes")
    .delete()
    .like("village", `${runId}%`);

  if (postalError) {
    console.warn("cleanup postal_codes:", postalError.message);
  }
}
