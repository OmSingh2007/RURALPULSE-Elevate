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
      ambulances: {
        Row: {
          created_at: string
          hospital_id: string | null
          id: string
          label: string
          lat: number
          lng: number
          node_id: string
          path: string[]
          patient_id: string | null
          status: Database["public"]["Enums"]["ambulance_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          hospital_id?: string | null
          id: string
          label: string
          lat: number
          lng: number
          node_id: string
          path?: string[]
          patient_id?: string | null
          status?: Database["public"]["Enums"]["ambulance_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          hospital_id?: string | null
          id?: string
          label?: string
          lat?: number
          lng?: number
          node_id?: string
          path?: string[]
          patient_id?: string | null
          status?: Database["public"]["Enums"]["ambulance_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambulances_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ambulances_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "network_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ambulances_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      feed_events: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["feed_kind"]
          message: string
          patient_id: string | null
          tier: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["feed_kind"]
          message: string
          patient_id?: string | null
          tier?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["feed_kind"]
          message?: string
          patient_id?: string | null
          tier?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "feed_events_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_alerts: {
        Row: {
          acked: boolean
          created_at: string
          eta_seconds: number
          hospital_id: string
          id: string
          patient_id: string
          required_medicine: string
          required_specialist: string
          tier: number
          updated_at: string
        }
        Insert: {
          acked?: boolean
          created_at?: string
          eta_seconds?: number
          hospital_id: string
          id?: string
          patient_id: string
          required_medicine?: string
          required_specialist?: string
          tier?: number
          updated_at?: string
        }
        Update: {
          acked?: boolean
          created_at?: string
          eta_seconds?: number
          hospital_id?: string
          id?: string
          patient_id?: string
          required_medicine?: string
          required_specialist?: string
          tier?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_alerts_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hospital_alerts_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          beds: number
          created_at: string
          id: string
          medicine_stock: Json
          name: string
          node_id: string
          specialists: string[]
          updated_at: string
        }
        Insert: {
          beds?: number
          created_at?: string
          id: string
          medicine_stock?: Json
          name: string
          node_id: string
          specialists?: string[]
          updated_at?: string
        }
        Update: {
          beds?: number
          created_at?: string
          id?: string
          medicine_stock?: Json
          name?: string
          node_id?: string
          specialists?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospitals_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "network_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      network_nodes: {
        Row: {
          created_at: string
          id: string
          lat: number
          lng: number
          name: string
          type: Database["public"]["Enums"]["node_type"]
          updated_at: string
          x: number
          y: number
        }
        Insert: {
          created_at?: string
          id: string
          lat: number
          lng: number
          name: string
          type: Database["public"]["Enums"]["node_type"]
          updated_at?: string
          x: number
          y: number
        }
        Update: {
          created_at?: string
          id?: string
          lat?: number
          lng?: number
          name?: string
          type?: Database["public"]["Enums"]["node_type"]
          updated_at?: string
          x?: number
          y?: number
        }
        Relationships: []
      }
      patients: {
        Row: {
          acked_by: string | null
          ambulance_id: string | null
          created_at: string
          eta_seconds: number
          hospital_id: string | null
          id: string
          node_id: string
          reported_by: string | null
          required_medicine: string
          required_specialist: string
          status: Database["public"]["Enums"]["patient_status"]
          symptoms: string[]
          tier: number
          updated_at: string
        }
        Insert: {
          acked_by?: string | null
          ambulance_id?: string | null
          created_at?: string
          eta_seconds?: number
          hospital_id?: string | null
          id?: string
          node_id: string
          reported_by?: string | null
          required_medicine?: string
          required_specialist?: string
          status?: Database["public"]["Enums"]["patient_status"]
          symptoms?: string[]
          tier?: number
          updated_at?: string
        }
        Update: {
          acked_by?: string | null
          ambulance_id?: string | null
          created_at?: string
          eta_seconds?: number
          hospital_id?: string | null
          id?: string
          node_id?: string
          reported_by?: string | null
          required_medicine?: string
          required_specialist?: string
          status?: Database["public"]["Enums"]["patient_status"]
          symptoms?: string[]
          tier?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patients_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patients_node_id_fkey"
            columns: ["node_id"]
            isOneToOne: false
            referencedRelation: "network_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ambulance_id: string | null
          created_at: string
          email: string | null
          full_name: string | null
          hospital_id: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        Insert: {
          ambulance_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          hospital_id?: string | null
          id: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          ambulance_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          hospital_id?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: []
      }
      road_edges: {
        Row: {
          closed: boolean
          created_at: string
          edge_id: string
          from_node: string
          minutes: number
          to_node: string
          updated_at: string
        }
        Insert: {
          closed?: boolean
          created_at?: string
          edge_id: string
          from_node: string
          minutes?: number
          to_node: string
          updated_at?: string
        }
        Update: {
          closed?: boolean
          created_at?: string
          edge_id?: string
          from_node?: string
          minutes?: number
          to_node?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "road_edges_from_node_fkey"
            columns: ["from_node"]
            isOneToOne: false
            referencedRelation: "network_nodes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "road_edges_to_node_fkey"
            columns: ["to_node"]
            isOneToOne: false
            referencedRelation: "network_nodes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      ambulance_status: "idle" | "enroute_patient" | "enroute_hospital"
      app_role: "dispatcher" | "ambulance" | "hospital"
      feed_kind:
        | "criticalAlert"
        | "routingFailure"
        | "hospitalAck"
        | "dispatchUpdate"
      node_type: "village" | "hospital" | "junction"
      patient_status:
        | "waiting"
        | "assigned"
        | "enroute"
        | "delivered"
        | "unrouted"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      ambulance_status: ["idle", "enroute_patient", "enroute_hospital"],
      app_role: ["dispatcher", "ambulance", "hospital"],
      feed_kind: [
        "criticalAlert",
        "routingFailure",
        "hospitalAck",
        "dispatchUpdate",
      ],
      node_type: ["village", "hospital", "junction"],
      patient_status: [
        "waiting",
        "assigned",
        "enroute",
        "delivered",
        "unrouted",
      ],
    },
  },
} as const
