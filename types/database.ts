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
            foreignKeyName: "orders_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          currency: string
          default_wait_minutes: number
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          currency?: string
          default_wait_minutes?: number
          id?: string
          name: string
        }
        Update: {
          currency?: string
          default_wait_minutes?: number
          id?: string
          name?: string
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
      tables: {
        Row: {
          id: string
          number: number
          restaurant_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          number: number
          restaurant_id: string
          token: string
        }
        Update: {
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
      _insert_order_lines: {
        Args: { p_items: Json; p_order_id: string }
        Returns: undefined
      }
      _order_items_total: { Args: { p_items: Json }; Returns: number }
      _validate_order_items: {
        Args: { p_items: Json; p_restaurant_id: string }
        Returns: undefined
      }
      cancel_my_order: {
        Args: { p_order_id: string; p_token: string }
        Returns: undefined
      }
      cancel_service_request: {
        Args: { p_request_id: string; p_token: string }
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
      create_order_staff: {
        Args: {
          p_items: Json
          p_note: string
          p_person: string
          p_table_id: string
        }
        Returns: string
      }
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
      order_status: { Args: { p_id: string }; Returns: string }
      order_tracking: { Args: { p_id: string }; Returns: Json }
      request_service:
        | { Args: { p_token: string; p_type: string }; Returns: string }
        | {
            Args: { p_payment_method: string; p_token: string; p_type: string }
            Returns: string
          }
      staff_cancel_order: {
        Args: { p_id: string; p_reason: string }
        Returns: undefined
      }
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
