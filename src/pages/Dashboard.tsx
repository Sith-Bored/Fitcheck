import { useState, useEffect } from 'react';
import { Flame, Apple, Scale, Droplet, Target, TrendingUp, TrendingDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface DailyStats {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  water: number;
}

interface UserProfile {
  daily_calorie_goal: number;
  daily_water_goal_ml: number;
  target_weight_kg: number | null;
}

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DailyStats>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fats: 0,
    water: 0,
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [currentWeight, setCurrentWeight] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadDashboardData();
    }
  }, [user]);

  const loadDashboardData = async () => {
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];

    const [mealsResult, waterResult, profileResult, weightResult] = await Promise.all([
      supabase
        .from('meal_logs')
        .select('*')
        .eq('user_id', user.id)
        .gte('logged_at', `${today}T00:00:00`)
        .lte('logged_at', `${today}T23:59:59`),
      supabase
        .from('water_logs')
        .select('amount_ml')
        .eq('user_id', user.id)
        .gte('logged_at', `${today}T00:00:00`)
        .lte('logged_at', `${today}T23:59:59`),
      supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle(),
      supabase
        .from('weight_logs')
        .select('weight_kg')
        .eq('user_id', user.id)
        .order('logged_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (mealsResult.data) {
      const totals = mealsResult.data.reduce(
        (acc, meal) => ({
          calories: acc.calories + meal.calories,
          protein: acc.protein + meal.protein_g,
          carbs: acc.carbs + meal.carbs_g,
          fats: acc.fats + meal.fats_g,
          water: acc.water,
        }),
        { calories: 0, protein: 0, carbs: 0, fats: 0, water: 0 }
      );

      setStats({
        ...totals,
        water: waterResult.data?.reduce((sum, log) => sum + log.amount_ml, 0) || 0,
      });
    }

    if (!profileResult.data) {
      await supabase.from('user_profiles').insert({
        id: user.id,
        height_cm: 170,
        daily_calorie_goal: 2000,
        daily_water_goal_ml: 2000,
        weekly_weight_goal_kg: 0.5,
      });
      setProfile({
        daily_calorie_goal: 2000,
        daily_water_goal_ml: 2000,
        target_weight_kg: null,
      });
    } else {
      setProfile(profileResult.data);
    }

    if (weightResult.data) {
      setCurrentWeight(weightResult.data.weight_kg);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  const calorieProgress = profile ? (stats.calories / profile.daily_calorie_goal) * 100 : 0;
  const waterProgress = profile ? (stats.water / profile.daily_water_goal_ml) * 100 : 0;
  const remainingCalories = profile ? profile.daily_calorie_goal - stats.calories : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Welcome Back!</h1>
        <p className="text-gray-600">Here's your health summary for today</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-orange-100 p-3 rounded-lg">
              <Flame className="w-6 h-6 text-orange-600" />
            </div>
            <span className="text-2xl font-bold text-gray-800">{stats.calories}</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-2">Calories</h3>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-orange-500 h-2 rounded-full transition-all"
              style={{ width: `${Math.min(calorieProgress, 100)}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {remainingCalories > 0 ? `${remainingCalories} remaining` : 'Goal reached!'}
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-blue-100 p-3 rounded-lg">
              <Apple className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-2xl font-bold text-gray-800">{stats.protein.toFixed(0)}g</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600">Protein</h3>
          <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
            <div>
              <span className="text-gray-500">Carbs:</span>
              <span className="ml-1 font-medium">{stats.carbs.toFixed(0)}g</span>
            </div>
            <div>
              <span className="text-gray-500">Fats:</span>
              <span className="ml-1 font-medium">{stats.fats.toFixed(0)}g</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-cyan-100 p-3 rounded-lg">
              <Droplet className="w-6 h-6 text-cyan-600" />
            </div>
            <span className="text-2xl font-bold text-gray-800">{(stats.water / 1000).toFixed(1)}L</span>
          </div>
          <h3 className="text-sm font-medium text-gray-600 mb-2">Water</h3>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-cyan-500 h-2 rounded-full transition-all"
              style={{ width: `${Math.min(waterProgress, 100)}%` }}
            ></div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Goal: {profile ? (profile.daily_water_goal_ml / 1000).toFixed(1) : 2}L
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-emerald-100 p-3 rounded-lg">
              <Scale className="w-6 h-6 text-emerald-600" />
            </div>
            <span className="text-2xl font-bold text-gray-800">
              {currentWeight ? `${currentWeight.toFixed(1)}kg` : 'N/A'}
            </span>
          </div>
          <h3 className="text-sm font-medium text-gray-600">Current Weight</h3>
          {profile?.target_weight_kg && currentWeight && (
            <div className="mt-3 text-xs">
              <span className="text-gray-500">Target:</span>
              <span className="ml-1 font-medium">{profile.target_weight_kg}kg</span>
            </div>
          )}
        </div>
      </div>

      {remainingCalories < 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6 mb-8">
          <div className="flex items-start">
            <Target className="w-6 h-6 text-yellow-600 mr-3 mt-1" />
            <div>
              <h3 className="font-semibold text-yellow-900 mb-2">Over Your Calorie Goal</h3>
              <p className="text-yellow-800 text-sm mb-3">
                You've consumed {Math.abs(remainingCalories).toFixed(0)} calories over your daily goal.
              </p>
              <div className="space-y-1 text-sm text-yellow-700">
                <p className="flex items-center">
                  <TrendingDown className="w-4 h-4 mr-2" />
                  Consider lighter meals tomorrow
                </p>
                <p className="flex items-center">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Add extra physical activity to balance it out
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {calorieProgress < 50 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 mb-8">
          <h3 className="font-semibold text-emerald-900 mb-2">Keep Going!</h3>
          <p className="text-emerald-800 text-sm">
            You're on track! Remember to log all your meals to stay consistent with your goals.
          </p>
        </div>
      )}
    </div>
  );
}
