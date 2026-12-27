export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      body_weight_logs: {
        Row: {
          created_at: string;
          id: string;
          recorded_date: string;
          updated_at: string;
          user_id: string;
          weight_kg: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          recorded_date: string;
          updated_at?: string;
          user_id: string;
          weight_kg: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          recorded_date?: string;
          updated_at?: string;
          user_id?: string;
          weight_kg?: number;
        };
        Relationships: [];
      };
      exercise_logs: {
        Row: {
          created_at: string;
          exercise_id: string;
          exercise_name_snapshot: string;
          id: string;
          log_date: string;
          notes: string;
          routine_id: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          exercise_id: string;
          exercise_name_snapshot: string;
          id?: string;
          log_date: string;
          notes?: string;
          routine_id?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          exercise_id?: string;
          exercise_name_snapshot?: string;
          id?: string;
          log_date?: string;
          notes?: string;
          routine_id?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "exercise_logs_user_id_exercise_id_fkey";
            columns: ["user_id", "exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["user_id", "id"];
          },
          {
            foreignKeyName: "exercise_logs_user_id_routine_id_fkey";
            columns: ["user_id", "routine_id"];
            isOneToOne: false;
            referencedRelation: "routines";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      exercises: {
        Row: {
          created_at: string;
          default_sets: number;
          equipment: string;
          exercise_type: string;
          id: string;
          is_archived: boolean;
          is_custom: boolean;
          is_favorite: boolean;
          max_reps: number;
          min_reps: number;
          name: string;
          pinned: boolean;
          primary_muscle: string;
          secondary_muscles: string[];
          updated_at: string;
          user_id: string;
          weight_increment: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          default_sets: number;
          equipment: string;
          exercise_type: string;
          id?: string;
          is_archived?: boolean;
          is_custom?: boolean;
          is_favorite?: boolean;
          max_reps: number;
          min_reps: number;
          name: string;
          pinned?: boolean;
          primary_muscle: string;
          secondary_muscles?: string[];
          updated_at?: string;
          user_id: string;
          weight_increment: number;
        };
        Update: {
          created_at?: string;
          default_sets?: number;
          equipment?: string;
          exercise_type?: string;
          id?: string;
          is_archived?: boolean;
          is_custom?: boolean;
          is_favorite?: boolean;
          max_reps?: number;
          min_reps?: number;
          name?: string;
          pinned?: boolean;
          primary_muscle?: string;
          secondary_muscles?: string[];
          updated_at?: string;
          user_id?: string;
          weight_increment?: number;
        };
        Relationships: [];
      };
      programs: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          is_active: boolean;
          is_favorite: boolean;
          name: string;
          training_days: number[];
          updated_at: string;
          user_id: string;
          weekly_frequency: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          id?: string;
          is_active?: boolean;
          is_favorite?: boolean;
          name: string;
          training_days: number[];
          updated_at?: string;
          user_id: string;
          weekly_frequency: number;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          is_active?: boolean;
          is_favorite?: boolean;
          name?: string;
          training_days?: number[];
          updated_at?: string;
          user_id?: string;
          weekly_frequency?: number;
        };
        Relationships: [];
      };
      routine_exercises: {
        Row: {
          created_at: string;
          exercise_id: string;
          id: string;
          position: number;
          routine_id: string;
          target_reps: NonNullable<Json>;
          target_sets: number;
          target_weights: NonNullable<Json>;
          updated_at: string;
          user_id: string;
          weight_increment: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          exercise_id: string;
          id?: string;
          position: number;
          routine_id: string;
          target_reps: NonNullable<Json>;
          target_sets: number;
          target_weights: NonNullable<Json>;
          updated_at?: string;
          user_id: string;
          weight_increment: number;
        };
        Update: {
          created_at?: string;
          exercise_id?: string;
          id?: string;
          position?: number;
          routine_id?: string;
          target_reps?: NonNullable<Json>;
          target_sets?: number;
          target_weights?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
          weight_increment?: number;
        };
        Relationships: [
          {
            foreignKeyName: "routine_exercises_user_id_exercise_id_fkey";
            columns: ["user_id", "exercise_id"];
            isOneToOne: false;
            referencedRelation: "exercises";
            referencedColumns: ["user_id", "id"];
          },
          {
            foreignKeyName: "routine_exercises_user_id_routine_id_fkey";
            columns: ["user_id", "routine_id"];
            isOneToOne: false;
            referencedRelation: "routines";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      routines: {
        Row: {
          created_at: string;
          exercise_order: number;
          id: string;
          is_favorite: boolean;
          name: string;
          program_id: string | null;
          training_days: number[];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          exercise_order: number;
          id?: string;
          is_favorite?: boolean;
          name: string;
          program_id?: string | null;
          training_days?: number[];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          exercise_order?: number;
          id?: string;
          is_favorite?: boolean;
          name?: string;
          program_id?: string | null;
          training_days?: number[];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "routines_user_id_program_id_fkey";
            columns: ["user_id", "program_id"];
            isOneToOne: false;
            referencedRelation: "programs";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      set_logs: {
        Row: {
          additional_weight: number;
          assistance_weight: number;
          created_at: string;
          exercise_log_id: string;
          id: string;
          notes: string;
          reps: number;
          set_number: number;
          set_type: string;
          updated_at: string;
          user_id: string;
          weight_kg: number;
        };
        ComputedFields: never;
        Insert: {
          additional_weight?: number;
          assistance_weight?: number;
          created_at?: string;
          exercise_log_id: string;
          id?: string;
          notes?: string;
          reps: number;
          set_number: number;
          set_type: string;
          updated_at?: string;
          user_id: string;
          weight_kg: number;
        };
        Update: {
          additional_weight?: number;
          assistance_weight?: number;
          created_at?: string;
          exercise_log_id?: string;
          id?: string;
          notes?: string;
          reps?: number;
          set_number?: number;
          set_type?: string;
          updated_at?: string;
          user_id?: string;
          weight_kg?: number;
        };
        Relationships: [
          {
            foreignKeyName: "set_logs_user_id_exercise_log_id_fkey";
            columns: ["user_id", "exercise_log_id"];
            isOneToOne: false;
            referencedRelation: "exercise_logs";
            referencedColumns: ["user_id", "id"];
          },
        ];
      };
      user_preferences: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          preferences: NonNullable<Json>;
          revision: string;
          target_body_weight: number | null;
          theme: string;
          updated_at: string;
          user_id: string;
          weekly_goal: number;
          weight_unit: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name: string;
          id?: string;
          preferences: NonNullable<Json>;
          revision?: string;
          target_body_weight?: number | null;
          theme: string;
          updated_at?: string;
          user_id: string;
          weekly_goal: number;
          weight_unit: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          preferences?: NonNullable<Json>;
          revision?: string;
          target_body_weight?: number | null;
          theme?: string;
          updated_at?: string;
          user_id?: string;
          weekly_goal?: number;
          weight_unit?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      read_liftlog: { Args: { known: string }; Returns: Json };
      sync_liftlog: {
        Args: { changes: Json; expected: string; token: string };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
