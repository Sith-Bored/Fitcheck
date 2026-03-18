import { useState, useEffect } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface NutrientData {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
}

export function Analytics() {
  const { user } = useAuth();
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');
  const [data, setData] = useState<NutrientData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadAnalyticsData();
    }
  }, [user, timeRange]);

  const loadAnalyticsData = async () => {
    if (!user) return;
    setLoading(true);

    const now = new Date();
    let startDate = new Date();
    let groupFormat: string;

    if (timeRange === 'week') {
      startDate.setDate(now.getDate() - 6);
      groupFormat = 'day';
    } else if (timeRange === 'month') {
      startDate.setDate(now.getDate() - 29);
      groupFormat = 'day';
    } else {
      startDate.setMonth(now.getMonth() - 11);
      groupFormat = 'month';
    }

    const { data: meals } = await supabase
      .from('meal_logs')
      .select('calories, protein_g, carbs_g, fats_g, logged_at')
      .eq('user_id', user.id)
      .gte('logged_at', startDate.toISOString())
      .order('logged_at', { ascending: true });

    if (meals) {
      const grouped: { [key: string]: NutrientData } = {};

      if (timeRange === 'year') {
        for (let i = 0; i < 12; i++) {
          const date = new Date(now);
          date.setMonth(now.getMonth() - (11 - i));
          const key = date.toISOString().slice(0, 7);
          grouped[key] = {
            date: date.toLocaleDateString('en-US', { month: 'short' }),
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
          };
        }
      } else {
        const days = timeRange === 'week' ? 7 : 30;
        for (let i = 0; i < days; i++) {
          const date = new Date(now);
          date.setDate(now.getDate() - (days - 1 - i));
          const key = date.toISOString().split('T')[0];
          grouped[key] = {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            calories: 0,
            protein: 0,
            carbs: 0,
            fats: 0,
          };
        }
      }

      meals.forEach((meal) => {
        const mealDate = new Date(meal.logged_at);
        const key = timeRange === 'year'
          ? mealDate.toISOString().slice(0, 7)
          : mealDate.toISOString().split('T')[0];

        if (grouped[key]) {
          grouped[key].calories += meal.calories;
          grouped[key].protein += meal.protein_g;
          grouped[key].carbs += meal.carbs_g;
          grouped[key].fats += meal.fats_g;
        }
      });

      if (timeRange === 'year') {
        Object.keys(grouped).forEach((key) => {
          const daysInMonth = new Date(
            parseInt(key.split('-')[0]),
            parseInt(key.split('-')[1]),
            0
          ).getDate();
          grouped[key].calories = Math.round(grouped[key].calories / daysInMonth);
          grouped[key].protein = Math.round(grouped[key].protein / daysInMonth);
          grouped[key].carbs = Math.round(grouped[key].carbs / daysInMonth);
          grouped[key].fats = Math.round(grouped[key].fats / daysInMonth);
        });
      }

      setData(Object.values(grouped));
    }

    setLoading(false);
  };

  const totals = data.reduce(
    (acc, day) => ({
      calories: acc.calories + day.calories,
      protein: acc.protein + day.protein,
      carbs: acc.carbs + day.carbs,
      fats: acc.fats + day.fats,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  const averages = {
    calories: Math.round(totals.calories / (data.length || 1)),
    protein: Math.round(totals.protein / (data.length || 1)),
    carbs: Math.round(totals.carbs / (data.length || 1)),
    fats: Math.round(totals.fats / (data.length || 1)),
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Progress Analytics</h1>
        <p className="text-gray-600">Track your nutrition trends over time</p>
      </div>

      <div className="flex gap-3 mb-8">
        <button
          onClick={() => setTimeRange('week')}
          className={`px-6 py-2 rounded-lg font-medium transition ${
            timeRange === 'week'
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          7 Days
        </button>
        <button
          onClick={() => setTimeRange('month')}
          className={`px-6 py-2 rounded-lg font-medium transition ${
            timeRange === 'month'
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          30 Days
        </button>
        <button
          onClick={() => setTimeRange('year')}
          className={`px-6 py-2 rounded-lg font-medium transition ${
            timeRange === 'year'
              ? 'bg-emerald-600 text-white'
              : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          12 Months
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="text-sm text-gray-600 mb-1">Avg. Calories</div>
          <div className="text-3xl font-bold text-orange-600">{averages.calories}</div>
          <div className="text-xs text-gray-500 mt-1">per day</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="text-sm text-gray-600 mb-1">Avg. Protein</div>
          <div className="text-3xl font-bold text-blue-600">{averages.protein}g</div>
          <div className="text-xs text-gray-500 mt-1">per day</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="text-sm text-gray-600 mb-1">Avg. Carbs</div>
          <div className="text-3xl font-bold text-purple-600">{averages.carbs}g</div>
          <div className="text-xs text-gray-500 mt-1">per day</div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="text-sm text-gray-600 mb-1">Avg. Fats</div>
          <div className="text-3xl font-bold text-yellow-600">{averages.fats}g</div>
          <div className="text-xs text-gray-500 mt-1">per day</div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-8 border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Calorie Consumption</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="date" stroke="#6b7280" />
            <YAxis stroke="#6b7280" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
              }}
            />
            <Line
              type="monotone"
              dataKey="calories"
              stroke="#f97316"
              strokeWidth={3}
              dot={{ fill: '#f97316', r: 4 }}
              name="Calories"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-8 border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Macronutrient Breakdown</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="date" stroke="#6b7280" />
            <YAxis stroke="#6b7280" label={{ value: 'Grams', angle: -90, position: 'insideLeft' }} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
              }}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="protein"
              stroke="#3b82f6"
              strokeWidth={2}
              dot={{ fill: '#3b82f6', r: 3 }}
              name="Protein (g)"
            />
            <Line
              type="monotone"
              dataKey="carbs"
              stroke="#a855f7"
              strokeWidth={2}
              dot={{ fill: '#a855f7', r: 3 }}
              name="Carbs (g)"
            />
            <Line
              type="monotone"
              dataKey="fats"
              stroke="#eab308"
              strokeWidth={2}
              dot={{ fill: '#eab308', r: 3 }}
              name="Fats (g)"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Daily Macros Distribution</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="date" stroke="#6b7280" />
            <YAxis stroke="#6b7280" />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
              }}
            />
            <Legend />
            <Bar dataKey="protein" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Protein (g)" />
            <Bar dataKey="carbs" fill="#a855f7" radius={[4, 4, 0, 0]} name="Carbs (g)" />
            <Bar dataKey="fats" fill="#eab308" radius={[4, 4, 0, 0]} name="Fats (g)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
