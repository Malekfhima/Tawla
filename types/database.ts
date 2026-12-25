export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          id: string
          name_ar: string
          name_en: string
          name_fr: string
          position: number
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name_ar: string
          name_en: string
          name_fr: string
          position?: number
          restaurant_id: string
        }
        Update: {
          id?: string
          name_ar?: string
          name_en?: string
          name_fr?: string
          position?: number
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      dietary_tags: {
        Row: {
          code: string
          id: string
          kind: string
          name_ar: string
          name_en: string
          name_fr: string
          position: number
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: string
          kind: string
          name_ar: string
          name_en: string
          name_fr: string
          position?: number
        }
        Update: {
          code?: string
          id?: string
          kind?: string
          name_ar?: string
          name_en?: string
          name_fr?: string
          position?: number
        }
        Relationships: []
      }
      loyalty_accounts: {
        Row: {
          created_at: string
          first_name: string
          id: string
          last_activity_at: string
          phone_hash: string
          rewards_available: number
          stamps: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_name: string
          id?: string
          last_activity_at?: string
          phone_hash: string
          rewards_available?: number
          stamps?: number
        }
        Update: {
          created_at?: string
          first_name?: string
          id?: string
          last_activity_at?: string
          phone_hash?: string
          rewards_available?: number
          stamps?: number
        }
        Relationships: []
      }
      loyalty_transactions: {
        Row: {
          account_id: string
          created_at: string
          delta: number
          id: string
          kind: string
          order_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          delta: number
          id?: string
          kind: string
          order_id?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          delta?: number
          id?: string
          kind?: string
          order_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "loyalty_transactions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "loyalty_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loyalty_transactions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_item_tags: {
        Row: {
          menu_item_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          menu_item_id: string
          tag_id: string
        }
        Update: {
          menu_item_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_item_tags_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_item_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "dietary_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          available: boolean
          category_id: string
          description_fr: string | null
          id: string
          image_blur: string | null
          image_url: string | null
          image_variants: Json | null
          name_ar: string
          name_en: string
          name_fr: string
          position: number
          price: number
        }
        ComputedFields: never
        Insert: {
          available?: boolean
          category_id: string
          description_fr?: string | null
          id?: string
          image_blur?: string | null
          image_url?: string | null
          image_variants?: Json | null
          name_ar: string
          name_en: string
          name_fr: string
          position?: number
          price: number
        }
        Update: {
          available?: boolean
          category_id?: string
          description_fr?: string | null
          id?: string
          image_blur?: string | null
          image_url?: string | null
          image_variants?: Json | null
          name_ar?: string
          name_en?: string
          name_fr?: string
          position?: number
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor: string | null
          created_at: string
          event: string
          id: string
          order_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          created_at?: string
          event: string
          id?: string
          order_id: string
          reason?: string | null
        }
        Update: {
          actor?: string | null
          created_at?: string
          event?: string
          id?: string
          order_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_events_actor_fkey"
            columns: ["actor"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          menu_item_id: string
          name: string
          order_id: string
          quantity: number
          ready: boolean
          shared: boolean
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          menu_item_id: string
          name: string
          order_id: string
          quantity: number
          ready?: boolean
          shared?: boolean
          unit_price: number
        }
        Update: {
          id?: string
          menu_item_id?: string
          name?: string
          order_id?: string
          quantity?: number
          ready?: boolean
          shared?: boolean
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_ratings: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          order_id: string
          rating: number
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          order_id: string
          rating: number
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_ratings_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          code: string | null
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          person_name: string
          ready_at: string | null
          served_at: string | null
          session_id: string | null
          status: string
          table_id: string
          total: number
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          person_name: string
          ready_at?: string | null
          served_at?: string | null
          session_id?: string | null
          status?: string
          table_id: string
          total?: number
        }
        Update: {
          code?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          person_name?: string
          ready_at?: string | null
          served_at?: string | null
          session_id?: string | null
          status?: string
          table_id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "orders_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "table_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          order_id: string | null
          paid_at: string | null
          provider_ref: string | null
          recorded_by: string | null
          session_id: string
          status: string
          tip: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          order_id?: string | null
          paid_at?: string | null
          provider_ref?: string | null
          recorded_by?: string | null
          session_id: string
          status?: string
          tip?: number
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          order_id?: string | null
          paid_at?: string | null
          provider_ref?: string | null
          recorded_by?: string | null
          session_id?: string
          status?: string
          tip?: number
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "payments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "table_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          currency: string
          default_wait_minutes: number
          id: string
          loyalty_reward_threshold: number
          name: string
          retention_days: number
          wait_late_minutes: number
          wait_warn_minutes: number
        }
        ComputedFields: never
        Insert: {
          currency?: string
          default_wait_minutes?: number
          id?: string
          loyalty_reward_threshold?: number
          name: string
          retention_days?: number
          wait_late_minutes?: number
          wait_warn_minutes?: number
        }
        Update: {
          currency?: string
          default_wait_minutes?: number
          id?: string
          loyalty_reward_threshold?: number
          name?: string
          retention_days?: number
          wait_late_minutes?: number
          wait_warn_minutes?: number
        }
        Relationships: []
      }
      service_requests: {
        Row: {
          created_at: string
          handled_by: string | null
          id: string
          payment_method: string | null
          status: string
          table_id: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handled_by?: string | null
          id?: string
          payment_method?: string | null
          status?: string
          table_id: string
          type: string
        }
        Update: {
          created_at?: string
          handled_by?: string | null
          id?: string
          payment_method?: string | null
          status?: string
          table_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "service_requests_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          role: string
          user_id: string
        }
        Update: {
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      table_sessions: {
        Row: {
          closed_at: string | null
          id: string
          opened_at: string
          table_id: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          id?: string
          opened_at?: string
          table_id: string
        }
        Update: {
          closed_at?: string | null
          id?: string
          opened_at?: string
          table_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_sessions_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      tables: {
        Row: {
          active: boolean
          id: string
          number: number
          restaurant_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          id?: string
          number: number
          restaurant_id: string
          token: string
        }
        Update: {
          active?: boolean
          id?: string
          number?: number
          restaurant_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "tables_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _bill_payload: { Args: { p_session_id: string }; Returns: Json }
      _bill_split: {
        Args: { p_mode: string; p_parts: number; p_session_id: string }
        Returns: Json
      }
      _ensure_open_session: { Args: { p_table_id: string }; Returns: string }
      _insert_order_lines: {
        Args: { p_items: Json; p_order_id: string }
        Returns: undefined
      }
      _order_items_total: { Args: { p_items: Json }; Returns: number }
      _session_for_table: { Args: { p_table_id: string }; Returns: string }
      _split_millimes: {
        Args: { p_parts: number; p_total_millimes: number }
        Returns: number[]
      }
      _validate_order_items: {
        Args: { p_items: Json; p_restaurant_id: string }
        Returns: undefined
      }
      bill_split_by_session: {
        Args: { p_mode: string; p_parts?: number; p_session_id: string }
        Returns: Json
      }
      bill_split_by_token: {
        Args: { p_mode: string; p_parts?: number; p_token: string }
        Returns: Json
      }
      cancel_my_order: {
        Args: { p_order_id: string; p_token: string }
        Returns: undefined
      }
      cancel_service_request: {
        Args: { p_request_id: string; p_token: string }
        Returns: undefined
      }
      close_table_session: {
        Args: { p_session_id: string }
        Returns: undefined
      }
      create_order: {
        Args: {
          p_items: Json
          p_note: string
          p_person: string
          p_token: string
        }
        Returns: string
      }
      create_order_once: {
        Args: {
          p_items: Json
          p_note: string
          p_person: string
          p_request_id: string
          p_token: string
        }
        Returns: string
      }
      create_order_staff: {
        Args: {
          p_items: Json
          p_note: string
          p_person: string
          p_table_id: string
        }
        Returns: string
      }
      customer_bill: { Args: { p_token: string }; Returns: Json }
      estimated_wait_minutes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_table_by_token: {
        Args: { p_token: string }
        Returns: {
          currency: string
          id: string
          number: number
          restaurant_id: string
          restaurant_name: string
        }[]
      }
      handle_service_request: { Args: { p_id: string }; Returns: undefined }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      loyalty_delete: { Args: { p_phone_hash: string }; Returns: boolean }
      loyalty_earn: {
        Args: {
          p_first_name: string
          p_order_id: string
          p_phone_hash: string
          p_token: string
        }
        Returns: Json
      }
      loyalty_export: { Args: { p_phone_hash: string }; Returns: Json }
      loyalty_redeem: { Args: { p_phone_hash: string }; Returns: Json }
      order_status: { Args: { p_id: string }; Returns: string }
      order_tracking: { Args: { p_id: string }; Returns: Json }
      purge_stale_data: { Args: Record<PropertyKey, never>; Returns: Json }
      record_table_payment: {
        Args: {
          p_amount: number
          p_method: string
          p_order_id?: string
          p_session_id: string
          p_tip?: number
        }
        Returns: string
      }
      request_service:
        | { Args: { p_token: string; p_type: string }; Returns: string }
        | {
            Args: { p_payment_method: string; p_token: string; p_type: string }
            Returns: string
          }
      set_menu_item_available: {
        Args: { p_available: boolean; p_item_id: string }
        Returns: undefined
      }
      set_table_active: {
        Args: { p_active: boolean; p_table_id: string }
        Returns: undefined
      }
      staff_cancel_order: {
        Args: { p_id: string; p_reason: string }
        Returns: undefined
      }
      staff_table_bill: { Args: { p_session_id: string }; Returns: Json }
      staff_update_order: {
        Args: { p_id: string; p_items: Json; p_note: string; p_person: string }
        Returns: undefined
      }
      submit_order_rating: {
        Args: { p_comment?: string; p_order_id: string; p_rating: number }
        Returns: undefined
      }
      table_orders: { Args: { p_token: string }; Returns: Json }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
