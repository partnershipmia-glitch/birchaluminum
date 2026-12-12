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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      comment_reports: {
        Row: {
          comment_id: string
          created_at: string
          id: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          id?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_reports_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          article_id: string
          author_name: string
          body: string
          created_at: string
          hidden: boolean
          id: string
          parent_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          author_name: string
          body: string
          created_at?: string
          hidden?: boolean
          id?: string
          parent_id?: string | null
          user_id: string
        }
        Update: {
          article_id?: string
          author_name?: string
          body?: string
          created_at?: string
          hidden?: boolean
          id?: string
          parent_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "news_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
        ]
      }
      commodities: {
        Row: {
          active: boolean
          basis: string
          category: string
          code: string
          created_at: string
          id: string
          name: string
          sort: number
          source: string
          source_url: string | null
          unit: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          basis: string
          category: string
          code: string
          created_at?: string
          id?: string
          name: string
          sort?: number
          source: string
          source_url?: string | null
          unit: string
        }
        Update: {
          active?: boolean
          basis?: string
          category?: string
          code?: string
          created_at?: string
          id?: string
          name?: string
          sort?: number
          source?: string
          source_url?: string | null
          unit?: string
        }
        Relationships: []
      }
      facilities: {
        Row: {
          activity_status: string | null
          address: string | null
          alloys: string | null
          annual_capacity_lb: number | null
          capabilities: string[]
          capacity: string | null
          capacity_source_url: string | null
          categories: string[]
          city: string | null
          company: string
          completion: string | null
          created_at: string
          email: string | null
          epa_registry_id: string | null
          hidden: boolean
          id: string
          kind: string
          lat: number
          linkedin: string | null
          lng: number
          name: string
          phone: string | null
          products: string | null
          scrap_types: string[]
          size: string | null
          source_urls: string[]
          state: string
          status: string
          verification: string
          verified_at: string | null
          website: string | null
          zip: string | null
        }
        ComputedFields: never
        Insert: {
          activity_status?: string | null
          address?: string | null
          alloys?: string | null
          annual_capacity_lb?: number | null
          capabilities?: string[]
          capacity?: string | null
          capacity_source_url?: string | null
          categories?: string[]
          city?: string | null
          company: string
          completion?: string | null
          created_at?: string
          email?: string | null
          epa_registry_id?: string | null
          hidden?: boolean
          id?: string
          kind: string
          lat: number
          linkedin?: string | null
          lng: number
          name: string
          phone?: string | null
          products?: string | null
          scrap_types?: string[]
          size?: string | null
          source_urls?: string[]
          state: string
          status: string
          verification?: string
          verified_at?: string | null
          website?: string | null
          zip?: string | null
        }
        Update: {
          activity_status?: string | null
          address?: string | null
          alloys?: string | null
          annual_capacity_lb?: number | null
          capabilities?: string[]
          capacity?: string | null
          capacity_source_url?: string | null
          categories?: string[]
          city?: string | null
          company?: string
          completion?: string | null
          created_at?: string
          email?: string | null
          epa_registry_id?: string | null
          hidden?: boolean
          id?: string
          kind?: string
          lat?: number
          linkedin?: string | null
          lng?: number
          name?: string
          phone?: string | null
          products?: string | null
          scrap_types?: string[]
          size?: string | null
          source_urls?: string[]
          state?: string
          status?: string
          verification?: string
          verified_at?: string | null
          website?: string | null
          zip?: string | null
        }
        Relationships: []
      }
      job_state: {
        Row: {
          job: string
          last_run: string | null
          locked_until: string | null
          paused_reason: string | null
        }
        ComputedFields: never
        Insert: {
          job: string
          last_run?: string | null
          locked_until?: string | null
          paused_reason?: string | null
        }
        Update: {
          job?: string
          last_run?: string | null
          locked_until?: string | null
          paused_reason?: string | null
        }
        Relationships: []
      }
      marketplace_admin_emails: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      marketplace_companies: {
        Row: {
          address: string
          admin_note: string | null
          business_email: string
          city: string
          contact_name: string
          created_at: string
          id: string
          legal_name: string
          phone: string
          phone_confirmed: boolean
          registry_confirmed: boolean
          reviewed_at: string | null
          reviewed_by: string | null
          state: string
          status: string
          updated_at: string
          us_basis: string
          user_id: string
          website: string | null
          zip: string
        }
        ComputedFields: never
        Insert: {
          address: string
          admin_note?: string | null
          business_email: string
          city: string
          contact_name: string
          created_at?: string
          id?: string
          legal_name: string
          phone: string
          phone_confirmed?: boolean
          registry_confirmed?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          state: string
          status?: string
          updated_at?: string
          us_basis?: string
          user_id: string
          website?: string | null
          zip: string
        }
        Update: {
          address?: string
          admin_note?: string | null
          business_email?: string
          city?: string
          contact_name?: string
          created_at?: string
          id?: string
          legal_name?: string
          phone?: string
          phone_confirmed?: boolean
          registry_confirmed?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          state?: string
          status?: string
          updated_at?: string
          us_basis?: string
          user_id?: string
          website?: string | null
          zip?: string
        }
        Relationships: []
      }
      marketplace_company_files: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
          path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
          path: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_company_files_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "marketplace_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_events: {
        Row: {
          action: string
          actor_id: string | null
          company_id: string | null
          created_at: string
          detail: NonNullable<Json>
          entity: string
          entity_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          company_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          entity: string
          entity_id: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          company_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          entity?: string
          entity_id?: string
          id?: string
        }
        Relationships: []
      }
      marketplace_listing_files: {
        Row: {
          created_at: string
          id: string
          kind: string
          listing_id: string
          name: string
          path: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          listing_id: string
          name: string
          path: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          listing_id?: string
          name?: string
          path?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_listing_files_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_listings: {
        Row: {
          admin_note: string | null
          alloy: string | null
          availability: string | null
          city: string
          company_id: string
          contact_email: string
          created_at: string
          delivery_terms: string | null
          expires_at: string | null
          id: string
          material: string
          price_per_lb: number | null
          published_at: string | null
          quantity_lb: number
          revision: number
          specs: string | null
          state: string
          status: string
          type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          alloy?: string | null
          availability?: string | null
          city: string
          company_id: string
          contact_email: string
          created_at?: string
          delivery_terms?: string | null
          expires_at?: string | null
          id?: string
          material: string
          price_per_lb?: number | null
          published_at?: string | null
          quantity_lb: number
          revision?: number
          specs?: string | null
          state: string
          status?: string
          type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_note?: string | null
          alloy?: string | null
          availability?: string | null
          city?: string
          company_id?: string
          contact_email?: string
          created_at?: string
          delivery_terms?: string | null
          expires_at?: string | null
          id?: string
          material?: string
          price_per_lb?: number | null
          published_at?: string | null
          quantity_lb?: number
          revision?: number
          specs?: string | null
          state?: string
          status?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_listings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "marketplace_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_reports: {
        Row: {
          created_at: string
          id: string
          listing_id: string
          reason: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          listing_id: string
          reason: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          listing_id?: string
          reason?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_reports_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "marketplace_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_settings: {
        Row: {
          id: boolean
          listing_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          listing_days?: number
          updated_at?: string
        }
        Update: {
          id?: boolean
          listing_days?: number
          updated_at?: string
        }
        Relationships: []
      }
      marketplace_verifications: {
        Row: {
          checks: NonNullable<Json>
          company_id: string
          created_at: string
          flags: string[]
          id: string
        }
        ComputedFields: never
        Insert: {
          checks?: NonNullable<Json>
          company_id: string
          created_at?: string
          flags?: string[]
          id?: string
        }
        Update: {
          checks?: NonNullable<Json>
          company_id?: string
          created_at?: string
          flags?: string[]
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_verifications_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "marketplace_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      news_articles: {
        Row: {
          category: string | null
          created_at: string
          id: string
          published_at: string
          source_id: string | null
          source_name: string
          summarized: boolean
          summary: string | null
          title: string
          url: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          published_at?: string
          source_id?: string | null
          source_name: string
          summarized?: boolean
          summary?: string | null
          title: string
          url: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          published_at?: string
          source_id?: string | null
          source_name?: string
          summarized?: boolean
          summary?: string | null
          title?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_articles_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "news_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      news_sources: {
        Row: {
          active: boolean
          feed_url: string | null
          id: string
          name: string
          site_url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          feed_url?: string | null
          id?: string
          name: string
          site_url: string
        }
        Update: {
          active?: boolean
          feed_url?: string | null
          id?: string
          name?: string
          site_url?: string
        }
        Relationships: []
      }
      price_points: {
        Row: {
          commodity_id: string
          created_at: string
          id: string
          note: string | null
          price: number
          recorded_at: string
        }
        ComputedFields: never
        Insert: {
          commodity_id: string
          created_at?: string
          id?: string
          note?: string | null
          price: number
          recorded_at?: string
        }
        Update: {
          commodity_id?: string
          created_at?: string
          id?: string
          note?: string | null
          price?: number
          recorded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "price_points_commodity_id_fkey"
            columns: ["commodity_id"]
            isOneToOne: false
            referencedRelation: "commodities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      commodity_latest: {
        Row: {
          commodity_id: string | null
          prev_price: number | null
          price: number | null
          recorded_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "price_points_commodity_id_fkey"
            columns: ["commodity_id"]
            isOneToOne: false
            referencedRelation: "commodities"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      mp_claim_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
