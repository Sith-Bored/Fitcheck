export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          height_cm: number
          daily_calorie_goal: number
          target_weight_kg: number | null
          weekly_weight_goal_kg: number
          daily_water_goal_ml: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          height_cm?: number
          daily_calorie_goal?: number
          target_weight_kg?: number | null
          weekly_weight_goal_kg?: number
          daily_water_goal_ml?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          height_cm?: number
          daily_calorie_goal?: number
          target_weight_kg?: number | null
          weekly_weight_goal_kg?: number
          daily_water_goal_ml?: number
          created_at?: string
          updated_at?: string
        }
      }
      food_items: {
        Row: {
          id: string
          name: string
          serving_size: string
          calories: number
          protein_g: number
          carbs_g: number
          fats_g: number
          fiber_g: number
          sugar_g: number
          sodium_mg: number
          is_preset: boolean
          user_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          serving_size?: string
          calories?: number
          protein_g?: number
          carbs_g?: number
          fats_g?: number
          fiber_g?: number
          sugar_g?: number
          sodium_mg?: number
          is_preset?: boolean
          user_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          serving_size?: string
          calories?: number
          protein_g?: number
          carbs_g?: number
          fats_g?: number
          fiber_g?: number
          sugar_g?: number
          sodium_mg?: number
          is_preset?: boolean
          user_id?: string | null
          created_at?: string
        }
      }
      meal_logs: {
        Row: {
          id: string
          user_id: string
          food_item_id: string | null
          meal_name: string
          meal_type: string
          serving_multiplier: number
          calories: number
          protein_g: number
          carbs_g: number
          fats_g: number
          fiber_g: number
          sugar_g: number
          sodium_mg: number
          logged_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          food_item_id?: string | null
          meal_name: string
          meal_type?: string
          serving_multiplier?: number
          calories?: number
          protein_g?: number
          carbs_g?: number
          fats_g?: number
          fiber_g?: number
          sugar_g?: number
          sodium_mg?: number
          logged_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          food_item_id?: string | null
          meal_name?: string
          meal_type?: string
          serving_multiplier?: number
          calories?: number
          protein_g?: number
          carbs_g?: number
          fats_g?: number
          fiber_g?: number
          sugar_g?: number
          sodium_mg?: number
          logged_at?: string
          created_at?: string
        }
      }
      weight_logs: {
        Row: {
          id: string
          user_id: string
          weight_kg: number
          bmi: number | null
          logged_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          weight_kg: number
          bmi?: number | null
          logged_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          weight_kg?: number
          bmi?: number | null
          logged_at?: string
          created_at?: string
        }
      }
      water_logs: {
        Row: {
          id: string
          user_id: string
          amount_ml: number
          logged_at: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          amount_ml: number
          logged_at?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          amount_ml?: number
          logged_at?: string
          created_at?: string
        }
      }
    }
  }
}
