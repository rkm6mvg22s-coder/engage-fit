export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      favorite_foods: {
        Row: {
          id: string;
          user_id: string;
          food_item_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          food_item_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          food_item_id?: string;
          created_at?: string;
        };
      };
      food_items: {
        Row: {
          id: string;
          user_id: string | null;
          name: string;
          unit: string;
          calories: number;
          protein: number;
          carbs: number;
          fat: number;
          is_favorite: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name: string;
          unit: string;
          calories: number;
          protein?: number;
          carbs?: number;
          fat?: number;
          is_favorite?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          name?: string;
          unit?: string;
          calories?: number;
          protein?: number;
          carbs?: number;
          fat?: number;
          is_favorite?: boolean;
          created_at?: string;
        };
      };
      meal_logs: {
        Row: {
          id: string;
          user_id: string;
          food_item_id: string | null;
          custom_food_name: string | null;
          amount: number;
          meal_type: "breakfast" | "lunch" | "dinner" | "snack";
          logged_at: string;
          note: string | null;
          unit_snapshot: string | null;
          calories_snapshot: number;
          protein_snapshot: number;
          carbs_snapshot: number;
          fat_snapshot: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          food_item_id?: string | null;
          custom_food_name?: string | null;
          amount: number;
          meal_type: "breakfast" | "lunch" | "dinner" | "snack";
          logged_at: string;
          note?: string | null;
          unit_snapshot?: string | null;
          calories_snapshot?: number;
          protein_snapshot?: number;
          carbs_snapshot?: number;
          fat_snapshot?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          food_item_id?: string | null;
          custom_food_name?: string | null;
          amount?: number;
          meal_type?: "breakfast" | "lunch" | "dinner" | "snack";
          logged_at?: string;
          note?: string | null;
          unit_snapshot?: string | null;
          calories_snapshot?: number;
          protein_snapshot?: number;
          carbs_snapshot?: number;
          fat_snapshot?: number;
          created_at?: string;
        };
      };
      users_profile: {
        Row: {
          id: string;
          user_id: string;
          height_cm: number;
          current_weight_kg: number;
          target_weight_kg: number;
          age: number | null;
          sex: "male" | "female" | "other" | "prefer_not_to_say" | null;
          activity_level: "low" | "medium" | "high";
          gain_rate_goal: number;
          calorie_target: number;
          protein_target: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          height_cm: number;
          current_weight_kg: number;
          target_weight_kg: number;
          age?: number | null;
          sex?: "male" | "female" | "other" | "prefer_not_to_say" | null;
          activity_level: "low" | "medium" | "high";
          gain_rate_goal: number;
          calorie_target: number;
          protein_target: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          height_cm?: number;
          current_weight_kg?: number;
          target_weight_kg?: number;
          age?: number | null;
          sex?: "male" | "female" | "other" | "prefer_not_to_say" | null;
          activity_level?: "low" | "medium" | "high";
          gain_rate_goal?: number;
          calorie_target?: number;
          protein_target?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      weight_logs: {
        Row: {
          id: string;
          user_id: string;
          weight_kg: number;
          logged_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          weight_kg: number;
          logged_at: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          weight_kg?: number;
          logged_at?: string;
          created_at?: string;
        };
      };
    };
  };
}

export type TableName = keyof Database["public"]["Tables"];

export type TableRow<T extends TableName> = Database["public"]["Tables"][T]["Row"];
export type TableInsert<T extends TableName> =
  Database["public"]["Tables"][T]["Insert"];
export type TableUpdate<T extends TableName> =
  Database["public"]["Tables"][T]["Update"];
