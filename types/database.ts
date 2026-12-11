// AUTO-GENERATED oleh Supabase CLI. Jangan diedit manual.
// Regenerate: npx supabase gen types typescript --db-url "$SUPABASE_DB_URL" --schema public

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      admin_sessions: {
        Row: {
          admin_id: string;
          created_at: string;
          expires_at: string;
          id: string;
          ip: unknown;
          revoked_at: string | null;
          token_hash: string;
          user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          admin_id: string;
          created_at?: string;
          expires_at: string;
          id?: string;
          ip?: unknown;
          revoked_at?: string | null;
          token_hash: string;
          user_agent?: string | null;
        };
        Update: {
          admin_id?: string;
          created_at?: string;
          expires_at?: string;
          id?: string;
          ip?: unknown;
          revoked_at?: string | null;
          token_hash?: string;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "admin_sessions_admin_id_fkey";
            columns: ["admin_id"];
            isOneToOne: false;
            referencedRelation: "admins";
            referencedColumns: ["id"];
          },
        ];
      };
      admins: {
        Row: {
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          is_active: boolean;
          last_login_at: string | null;
          password_hash: string;
          role: Database["public"]["Enums"]["admin_role"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          email: string;
          full_name: string;
          id?: string;
          is_active?: boolean;
          last_login_at?: string | null;
          password_hash: string;
          role?: Database["public"]["Enums"]["admin_role"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          last_login_at?: string | null;
          password_hash?: string;
          role?: Database["public"]["Enums"]["admin_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
      auth_attempts: {
        Row: {
          action: string;
          created_at: string;
          id: number;
          identifier_hash: string;
          ip: unknown;
          success: boolean;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          created_at?: string;
          id?: never;
          identifier_hash: string;
          ip?: unknown;
          success?: boolean;
        };
        Update: {
          action?: string;
          created_at?: string;
          id?: never;
          identifier_hash?: string;
          ip?: unknown;
          success?: boolean;
        };
        Relationships: [];
      };
      cart_events: {
        Row: {
          created_at: string;
          event_type: Database["public"]["Enums"]["cart_event_type"];
          id: number;
          product_id: string | null;
          quantity: number;
          referrer: string | null;
          session_id: string;
          store_id: string;
          unit_price: number | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          event_type: Database["public"]["Enums"]["cart_event_type"];
          id?: never;
          product_id?: string | null;
          quantity?: number;
          referrer?: string | null;
          session_id: string;
          store_id: string;
          unit_price?: number | null;
        };
        Update: {
          created_at?: string;
          event_type?: Database["public"]["Enums"]["cart_event_type"];
          id?: never;
          product_id?: string | null;
          quantity?: number;
          referrer?: string | null;
          session_id?: string;
          store_id?: string;
          unit_price?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "cart_events_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_events_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "v_cart_insights";
            referencedColumns: ["product_id"];
          },
          {
            foreignKeyName: "cart_events_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "v_product_performance";
            referencedColumns: ["product_id"];
          },
          {
            foreignKeyName: "cart_events_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "cart_events_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "v_store_overview";
            referencedColumns: ["store_id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          slug: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          created_at: string;
          id: string;
          line_total: number | null;
          order_id: string;
          product_id: string | null;
          product_name: string;
          product_sku: string | null;
          quantity: number;
          unit_price: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          line_total?: never;
          order_id: string;
          product_id?: string | null;
          product_name: string;
          product_sku?: string | null;
          quantity: number;
          unit_price: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          line_total?: never;
          order_id?: string;
          product_id?: string | null;
          product_name?: string;
          product_sku?: string | null;
          quantity?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "v_cart_insights";
            referencedColumns: ["product_id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "v_product_performance";
            referencedColumns: ["product_id"];
          },
        ];
      };
      orders: {
        Row: {
          address_line: string;
          checkout_token: string;
          city: string | null;
          completed_at: string | null;
          created_at: string;
          customer_email: string;
          customer_name: string;
          customer_phone: string;
          district: string | null;
          id: string;
          notes: string | null;
          order_number: string;
          postal_code: string | null;
          province: string | null;
          session_id: string | null;
          shipping_cost: number;
          shipping_courier: string | null;
          shipping_etd: string | null;
          shipping_pending: boolean;
          shipping_service: string | null;
          status: Database["public"]["Enums"]["order_status"];
          store_id: string;
          subtotal: number;
          total: number;
          updated_at: string;
          village: string | null;
        };
        ComputedFields: never;
        Insert: {
          address_line: string;
          checkout_token: string;
          city?: string | null;
          completed_at?: string | null;
          created_at?: string;
          customer_email: string;
          customer_name: string;
          customer_phone: string;
          district?: string | null;
          id?: string;
          notes?: string | null;
          order_number?: string;
          postal_code?: string | null;
          province?: string | null;
          session_id?: string | null;
          shipping_cost?: number;
          shipping_courier?: string | null;
          shipping_etd?: string | null;
          shipping_pending?: boolean;
          shipping_service?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          store_id: string;
          subtotal: number;
          total: number;
          updated_at?: string;
          village?: string | null;
        };
        Update: {
          address_line?: string;
          checkout_token?: string;
          city?: string | null;
          completed_at?: string | null;
          created_at?: string;
          customer_email?: string;
          customer_name?: string;
          customer_phone?: string;
          district?: string | null;
          id?: string;
          notes?: string | null;
          order_number?: string;
          postal_code?: string | null;
          province?: string | null;
          session_id?: string | null;
          shipping_cost?: number;
          shipping_courier?: string | null;
          shipping_etd?: string | null;
          shipping_pending?: boolean;
          shipping_service?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          store_id?: string;
          subtotal?: number;
          total?: number;
          updated_at?: string;
          village?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "v_store_overview";
            referencedColumns: ["store_id"];
          },
        ];
      };
      postal_codes: {
        Row: {
          city: string;
          city_id: string | null;
          district: string;
          id: number;
          postal_code: string;
          province: string;
          village: string;
        };
        ComputedFields: never;
        Insert: {
          city: string;
          city_id?: string | null;
          district: string;
          id?: never;
          postal_code: string;
          province: string;
          village: string;
        };
        Update: {
          city?: string;
          city_id?: string | null;
          district?: string;
          id?: never;
          postal_code?: string;
          province?: string;
          village?: string;
        };
        Relationships: [];
      };
      product_images: {
        Row: {
          alt_text: string | null;
          created_at: string;
          id: string;
          is_primary: boolean;
          product_id: string;
          sort_order: number;
          storage_path: string | null;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          product_id: string;
          sort_order?: number;
          storage_path?: string | null;
          url: string;
        };
        Update: {
          alt_text?: string | null;
          created_at?: string;
          id?: string;
          is_primary?: boolean;
          product_id?: string;
          sort_order?: number;
          storage_path?: string | null;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "v_cart_insights";
            referencedColumns: ["product_id"];
          },
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "v_product_performance";
            referencedColumns: ["product_id"];
          },
        ];
      };
      products: {
        Row: {
          category_id: string | null;
          compare_at_price: number | null;
          created_at: string;
          description: string | null;
          id: string;
          is_featured: boolean;
          name: string;
          price: number;
          sku: string | null;
          slug: string;
          status: Database["public"]["Enums"]["product_status"];
          stock: number;
          store_id: string;
          updated_at: string;
          weight_grams: number;
        };
        ComputedFields: never;
        Insert: {
          category_id?: string | null;
          compare_at_price?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_featured?: boolean;
          name: string;
          price: number;
          sku?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["product_status"];
          stock?: number;
          store_id: string;
          updated_at?: string;
          weight_grams?: number;
        };
        Update: {
          category_id?: string | null;
          compare_at_price?: number | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          is_featured?: boolean;
          name?: string;
          price?: number;
          sku?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["product_status"];
          stock?: number;
          store_id?: string;
          updated_at?: string;
          weight_grams?: number;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "v_store_overview";
            referencedColumns: ["store_id"];
          },
        ];
      };
      rate_limit_buckets: {
        Row: {
          count: number;
          key: string;
          reset_at: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          count?: number;
          key: string;
          reset_at: string;
          updated_at?: string;
        };
        Update: {
          count?: number;
          key?: string;
          reset_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stores: {
        Row: {
          approved_at: string | null;
          approved_by: string | null;
          contact_email: string | null;
          created_at: string;
          currency: string;
          description: string | null;
          id: string;
          logo_url: string | null;
          low_stock_threshold: number;
          name: string;
          origin_address: string | null;
          origin_city: string | null;
          origin_city_id: string | null;
          origin_postal_code: string | null;
          origin_province: string | null;
          owner_id: string;
          rejection_reason: string | null;
          slug: string;
          status: Database["public"]["Enums"]["store_status"];
          tagline: string | null;
          updated_at: string;
          whatsapp_number: string;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          approved_by?: string | null;
          contact_email?: string | null;
          created_at?: string;
          currency?: string;
          description?: string | null;
          id?: string;
          logo_url?: string | null;
          low_stock_threshold?: number;
          name: string;
          origin_address?: string | null;
          origin_city?: string | null;
          origin_city_id?: string | null;
          origin_postal_code?: string | null;
          origin_province?: string | null;
          owner_id: string;
          rejection_reason?: string | null;
          slug: string;
          status?: Database["public"]["Enums"]["store_status"];
          tagline?: string | null;
          updated_at?: string;
          whatsapp_number: string;
        };
        Update: {
          approved_at?: string | null;
          approved_by?: string | null;
          contact_email?: string | null;
          created_at?: string;
          currency?: string;
          description?: string | null;
          id?: string;
          logo_url?: string | null;
          low_stock_threshold?: number;
          name?: string;
          origin_address?: string | null;
          origin_city?: string | null;
          origin_city_id?: string | null;
          origin_postal_code?: string | null;
          origin_province?: string | null;
          owner_id?: string;
          rejection_reason?: string | null;
          slug?: string;
          status?: Database["public"]["Enums"]["store_status"];
          tagline?: string | null;
          updated_at?: string;
          whatsapp_number?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stores_approved_by_fkey";
            columns: ["approved_by"];
            isOneToOne: false;
            referencedRelation: "admins";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stores_owner_id_fkey";
            columns: ["owner_id"];
            isOneToOne: true;
            referencedRelation: "admins";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      v_cart_insights: {
        Row: {
          adds_7d: number | null;
          last_added_at: string | null;
          name: string;
          product_id: string;
          slug: string;
          store_id: string;
          unique_sessions_7d: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "v_store_overview";
            referencedColumns: ["store_id"];
          },
        ];
      };
      v_pos_daily_summary: {
        Row: {
          avg_order_value: number | null;
          gross_revenue: number | null;
          items_sold: number | null;
          metric_date: string | null;
          orders_count: number | null;
          store_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "orders_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "v_store_overview";
            referencedColumns: ["store_id"];
          },
        ];
      };
      v_product_performance: {
        Row: {
          name: string;
          product_id: string;
          revenue: number | null;
          slug: string;
          stock: number;
          store_id: string;
          units_sold: number | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "v_store_overview";
            referencedColumns: ["store_id"];
          },
        ];
      };
      v_store_overview: {
        Row: {
          active_products: number | null;
          created_at: string;
          name: string;
          orders_count: number | null;
          revenue_30d: number | null;
          slug: string;
          status: Database["public"]["Enums"]["store_status"];
          store_id: string;
        };
        ComputedFields: never;
        Insert: {
          active_products?: never;
          created_at?: string | null;
          name?: string | null;
          orders_count?: never;
          revenue_30d?: never;
          slug?: string | null;
          status?: Database["public"]["Enums"]["store_status"] | null;
          store_id?: string | null;
        };
        Update: {
          active_products?: never;
          created_at?: string | null;
          name?: string | null;
          orders_count?: never;
          revenue_30d?: never;
          slug?: string | null;
          status?: Database["public"]["Enums"]["store_status"] | null;
          store_id?: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      consume_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_seconds: number };
        Returns: Array<{ allowed: boolean; remaining: number; reset_at: string }>;
      };
      create_checkout: { Args: { p_payload: Json }; Returns: Json };
      current_admin_id: { Args: Record<PropertyKey, never>; Returns: string };
      current_store_id: { Args: Record<PropertyKey, never>; Returns: string };
      generate_order_number: { Args: Record<PropertyKey, never>; Returns: string };
      is_seller: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_superadmin: { Args: Record<PropertyKey, never>; Returns: boolean };
      register_seller: {
        Args: {
          p_email: string;
          p_full_name: string;
          p_origin_address?: string;
          p_origin_city?: string;
          p_origin_city_id?: string;
          p_origin_postal_code?: string;
          p_origin_province?: string;
          p_password_hash: string;
          p_store_name: string;
          p_store_slug: string;
          p_whatsapp_number: string;
        };
        Returns: string;
      };
      set_order_status: {
        Args: {
          p_order_id: string;
          p_status: Database["public"]["Enums"]["order_status"];
          p_store_id: string;
        };
        Returns: undefined;
      };
      set_store_status: {
        Args: {
          p_actor: string;
          p_status: Database["public"]["Enums"]["store_status"];
          p_store_id: string;
        };
        Returns: undefined;
      };
      show_limit: { Args: Record<PropertyKey, never>; Returns: number };
      show_trgm: { Args: { "": string }; Returns: string[] };
    };
    Enums: {
      admin_role: "superadmin" | "seller";
      cart_event_type:
        "add" | "update" | "remove" | "clear" | "checkout_started" | "checkout_completed";
      order_status:
        | "pending"
        | "whatsapp_sent"
        | "confirmed"
        | "processing"
        | "shipped"
        | "completed"
        | "cancelled";
      product_status: "draft" | "active" | "archived";
      store_status: "pending" | "active" | "suspended";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      admin_role: ["superadmin", "seller"],
      cart_event_type: [
        "add",
        "update",
        "remove",
        "clear",
        "checkout_started",
        "checkout_completed",
      ],
      order_status: [
        "pending",
        "whatsapp_sent",
        "confirmed",
        "processing",
        "shipped",
        "completed",
        "cancelled",
      ],
      product_status: ["draft", "active", "archived"],
      store_status: ["pending", "active", "suspended"],
    },
  },
} as const;
