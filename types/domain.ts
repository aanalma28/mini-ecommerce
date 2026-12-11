import type { Database, Tables } from "./database";

export type Admin = Tables<"admins">;
export type AdminSession = Tables<"admin_sessions">;
export type Store = Tables<"stores">;
export type Category = Tables<"categories">;
export type Product = Tables<"products">;
export type ProductImage = Tables<"product_images">;
export type CartEvent = Tables<"cart_events">;
export type PostalCode = Tables<"postal_codes">;
export type Order = Tables<"orders">;
export type OrderItem = Tables<"order_items">;

export type AdminRole = Database["public"]["Enums"]["admin_role"];
export type StoreStatus = Database["public"]["Enums"]["store_status"];
export type ProductStatus = Database["public"]["Enums"]["product_status"];
export type OrderStatus = Database["public"]["Enums"]["order_status"];
export type CartEventType = Database["public"]["Enums"]["cart_event_type"];

export type PublicStore = Store;

export type ProductWithImages = Product & {
  product_images: ProductImage[];
};

export type PublicProduct = ProductWithImages & {
  stores: Pick<
    Store,
    "id" | "name" | "slug" | "status" | "origin_city" | "origin_province" | "whatsapp_number"
  > | null;
};

export type OrderWithItems = Order & {
  order_items: OrderItem[];
};

export type OrderWithStore = OrderWithItems & {
  stores: Pick<Store, "id" | "name" | "slug" | "whatsapp_number"> | null;
};

export type DailySummaryRow = Database["public"]["Views"]["v_pos_daily_summary"]["Row"];
export type ProductPerformanceRow = Database["public"]["Views"]["v_product_performance"]["Row"];
export type CartInsightRow = Database["public"]["Views"]["v_cart_insights"]["Row"];
export type StoreOverviewRow = Database["public"]["Views"]["v_store_overview"]["Row"];
