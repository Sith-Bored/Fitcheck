/*
  # FitCheck Health Tracking Schema

  1. New Tables
    - `user_profiles`
      - `id` (uuid, primary key, references auth.users)
      - `height_cm` (numeric) - user height in centimeters
      - `daily_calorie_goal` (integer) - target daily calories
      - `target_weight_kg` (numeric) - weight loss goal
      - `weekly_weight_goal_kg` (numeric) - weekly weight change goal
      - `daily_water_goal_ml` (integer) - daily water intake goal
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `food_items`
      - `id` (uuid, primary key)
      - `name` (text) - food name
      - `serving_size` (text) - serving description
      - `calories` (numeric)
      - `protein_g` (numeric)
      - `carbs_g` (numeric)
      - `fats_g` (numeric)
      - `fiber_g` (numeric)
      - `sugar_g` (numeric)
      - `sodium_mg` (numeric)
      - `is_preset` (boolean) - whether it's from preset menu
      - `user_id` (uuid, nullable) - for custom user foods
      - `created_at` (timestamptz)
    
    - `meal_logs`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `food_item_id` (uuid, references food_items, nullable)
      - `meal_name` (text) - custom meal name
      - `meal_type` (text) - breakfast, lunch, dinner, snack
      - `serving_multiplier` (numeric) - how many servings
      - `calories` (numeric)
      - `protein_g` (numeric)
      - `carbs_g` (numeric)
      - `fats_g` (numeric)
      - `fiber_g` (numeric)
      - `sugar_g` (numeric)
      - `sodium_mg` (numeric)
      - `logged_at` (timestamptz)
      - `created_at` (timestamptz)
    
    - `weight_logs`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `weight_kg` (numeric)
      - `bmi` (numeric)
      - `logged_at` (timestamptz)
      - `created_at` (timestamptz)
    
    - `water_logs`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references auth.users)
      - `amount_ml` (integer)
      - `logged_at` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users to manage their own data
*/

-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  height_cm numeric DEFAULT 170,
  daily_calorie_goal integer DEFAULT 2000,
  target_weight_kg numeric,
  weekly_weight_goal_kg numeric DEFAULT 0.5,
  daily_water_goal_ml integer DEFAULT 2000,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON user_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON user_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON user_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Create food_items table
CREATE TABLE IF NOT EXISTS food_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  serving_size text DEFAULT '1 serving',
  calories numeric NOT NULL DEFAULT 0,
  protein_g numeric DEFAULT 0,
  carbs_g numeric DEFAULT 0,
  fats_g numeric DEFAULT 0,
  fiber_g numeric DEFAULT 0,
  sugar_g numeric DEFAULT 0,
  sodium_mg numeric DEFAULT 0,
  is_preset boolean DEFAULT false,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE food_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view preset foods"
  ON food_items FOR SELECT
  TO authenticated
  USING (is_preset = true OR user_id = auth.uid());

CREATE POLICY "Users can insert own custom foods"
  ON food_items FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND is_preset = false);

CREATE POLICY "Users can update own custom foods"
  ON food_items FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid() AND is_preset = false)
  WITH CHECK (user_id = auth.uid() AND is_preset = false);

CREATE POLICY "Users can delete own custom foods"
  ON food_items FOR DELETE
  TO authenticated
  USING (user_id = auth.uid() AND is_preset = false);

-- Create meal_logs table
CREATE TABLE IF NOT EXISTS meal_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  food_item_id uuid REFERENCES food_items(id) ON DELETE SET NULL,
  meal_name text NOT NULL,
  meal_type text DEFAULT 'snack',
  serving_multiplier numeric DEFAULT 1,
  calories numeric NOT NULL DEFAULT 0,
  protein_g numeric DEFAULT 0,
  carbs_g numeric DEFAULT 0,
  fats_g numeric DEFAULT 0,
  fiber_g numeric DEFAULT 0,
  sugar_g numeric DEFAULT 0,
  sodium_mg numeric DEFAULT 0,
  logged_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE meal_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own meal logs"
  ON meal_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own meal logs"
  ON meal_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own meal logs"
  ON meal_logs FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own meal logs"
  ON meal_logs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Create weight_logs table
CREATE TABLE IF NOT EXISTS weight_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  weight_kg numeric NOT NULL,
  bmi numeric,
  logged_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE weight_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own weight logs"
  ON weight_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own weight logs"
  ON weight_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own weight logs"
  ON weight_logs FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own weight logs"
  ON weight_logs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Create water_logs table
CREATE TABLE IF NOT EXISTS water_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_ml integer NOT NULL,
  logged_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE water_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own water logs"
  ON water_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own water logs"
  ON water_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own water logs"
  ON water_logs FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own water logs"
  ON water_logs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Insert preset food items
INSERT INTO food_items (name, serving_size, calories, protein_g, carbs_g, fats_g, fiber_g, sugar_g, sodium_mg, is_preset) VALUES
  ('Chicken Breast (Grilled)', '100g', 165, 31, 0, 3.6, 0, 0, 74, true),
  ('Brown Rice (Cooked)', '1 cup', 216, 5, 45, 1.8, 3.5, 0.7, 10, true),
  ('Salmon (Grilled)', '100g', 206, 22, 0, 12, 0, 0, 59, true),
  ('Broccoli (Steamed)', '1 cup', 55, 3.7, 11, 0.6, 5.1, 2.2, 64, true),
  ('Banana', '1 medium', 105, 1.3, 27, 0.4, 3.1, 14, 1, true),
  ('Apple', '1 medium', 95, 0.5, 25, 0.3, 4.4, 19, 2, true),
  ('Greek Yogurt', '1 cup', 100, 17, 6, 0.7, 0, 6, 70, true),
  ('Oatmeal (Cooked)', '1 cup', 154, 6, 27, 3, 4, 1, 9, true),
  ('Eggs (Boiled)', '2 large', 155, 13, 1.1, 11, 0, 1.1, 124, true),
  ('Almonds', '1 oz (23 nuts)', 164, 6, 6, 14, 3.5, 1.2, 0, true),
  ('Sweet Potato (Baked)', '1 medium', 103, 2.3, 24, 0.2, 3.8, 7.4, 41, true),
  ('Avocado', '1/2 fruit', 120, 1.5, 6, 11, 5, 0.5, 5, true),
  ('Spinach (Raw)', '2 cups', 14, 1.8, 2.2, 0.2, 1.4, 0.3, 47, true),
  ('Whole Wheat Bread', '2 slices', 160, 8, 28, 2, 4, 4, 280, true),
  ('Peanut Butter', '2 tbsp', 188, 8, 7, 16, 2, 3, 152, true);
