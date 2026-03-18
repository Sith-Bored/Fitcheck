import { useState, useEffect } from 'react';
import { Droplet, Plus } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface WaterLog {
  id: string;
  amount_ml: number;
  logged_at: string;
}

export function WaterTracker() {
  const { user } = useAuth();
  const [dailyTotal, setDailyTotal] = useState(0);
  const [dailyGoal, setDailyGoal] = useState(2000);
  const [weeklyData, setWeeklyData] = useState<{ day: string; amount: number }[]>([]);
  const [todayLogs, setTodayLogs] = useState<WaterLog[]>([]);

  useEffect(() => {
    if (user) {
      loadWaterData();
      loadProfile();
    }
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('user_profiles')
      .select('daily_water_goal_ml')
      .eq('id', user.id)
      .maybeSingle();

    if (data) {
      setDailyGoal(data.daily_water_goal_ml);
    }
  };

  const loadWaterData = async () => {
    if (!user) return;

    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    const { data: todayData } = await supabase
      .from('water_logs')
      .select('*')
      .eq('user_id', user.id)
      .gte('logged_at', `${todayStr}T00:00:00`)
      .lte('logged_at', `${todayStr}T23:59:59`)
      .order('logged_at', { ascending: false });

    if (todayData) {
      setTodayLogs(todayData);
      const total = todayData.reduce((sum, log) => sum + log.amount_ml, 0);
      setDailyTotal(total);
    }

    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 6);

    const { data: weekData } = await supabase
      .from('water_logs')
      .select('amount_ml, logged_at')
      .eq('user_id', user.id)
      .gte('logged_at', sevenDaysAgo.toISOString())
      .order('logged_at', { ascending: true });

    if (weekData) {
      const grouped: { [key: string]: number } = {};

      for (let i = 0; i < 7; i++) {
        const date = new Date(today);
        date.setDate(today.getDate() - (6 - i));
        const dateStr = date.toISOString().split('T')[0];
        grouped[dateStr] = 0;
      }

      weekData.forEach((log) => {
        const dateStr = log.logged_at.split('T')[0];
        if (grouped[dateStr] !== undefined) {
          grouped[dateStr] += log.amount_ml;
        }
      });

      const chartData = Object.entries(grouped).map(([date, amount]) => ({
        day: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
        amount: amount / 1000,
      }));

      setWeeklyData(chartData);
    }
  };

  const addWater = async (amount: number) => {
    if (!user) return;

    await supabase.from('water_logs').insert({
      user_id: user.id,
      amount_ml: amount,
    });

    loadWaterData();
  };

  const progress = (dailyTotal / dailyGoal) * 100;
  const glassesConsumed = Math.floor(dailyTotal / 250);
  const remaining = Math.max(0, dailyGoal - dailyTotal);

  const quickAmounts = [
    { label: '1 Glass', ml: 250 },
    { label: '1 Bottle', ml: 500 },
    { label: '1 Liter', ml: 1000 },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Water Tracker</h1>
        <p className="text-gray-600">Stay hydrated and track your daily water intake</p>
      </div>

      <div className="bg-gradient-to-br from-cyan-50 to-blue-50 rounded-xl shadow-sm p-8 mb-8 border border-cyan-100">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-white rounded-full shadow-md mb-4">
            <Droplet className="w-12 h-12 text-cyan-500" />
          </div>
          <h2 className="text-5xl font-bold text-cyan-700 mb-2">
            {(dailyTotal / 1000).toFixed(1)}L
          </h2>
          <p className="text-cyan-600">
            of {(dailyGoal / 1000).toFixed(1)}L goal
          </p>
        </div>

        <div className="relative w-full h-8 bg-cyan-100 rounded-full overflow-hidden mb-4">
          <div
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all duration-500 rounded-full"
            style={{ width: `${Math.min(progress, 100)}%` }}
          >
            <div className="absolute inset-0 bg-white opacity-20 animate-pulse"></div>
          </div>
        </div>

        <div className="text-center text-sm text-cyan-700 mb-6">
          <p className="font-medium">
            {progress >= 100 ? 'Goal Achieved!' : `${glassesConsumed} glasses consumed`}
          </p>
          <p className="text-cyan-600">
            {remaining > 0 ? `${(remaining / 1000).toFixed(1)}L remaining` : 'Keep up the great work!'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {quickAmounts.map((amount) => (
            <button
              key={amount.ml}
              onClick={() => addWater(amount.ml)}
              className="bg-white hover:bg-cyan-50 text-cyan-700 py-3 px-4 rounded-lg font-medium shadow-sm hover:shadow transition border border-cyan-200"
            >
              <Plus className="w-5 h-5 mx-auto mb-1" />
              <div className="text-sm">{amount.label}</div>
              <div className="text-xs text-cyan-600">{amount.ml}ml</div>
            </button>
          ))}
        </div>
      </div>

      {progress < 50 && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8">
          <h3 className="font-semibold text-blue-900 mb-2">Hydration Reminder</h3>
          <p className="text-blue-800 text-sm mb-3">
            You're at {progress.toFixed(0)}% of your daily goal. Remember to drink water regularly throughout the day!
          </p>
          <div className="space-y-1 text-sm text-blue-700">
            <p>💧 Keep a water bottle nearby</p>
            <p>💧 Set hourly reminders</p>
            <p>💧 Drink before meals</p>
          </div>
        </div>
      )}

      {weeklyData.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">7-Day History</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={weeklyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="day" stroke="#6b7280" />
              <YAxis stroke="#6b7280" label={{ value: 'Liters', angle: -90, position: 'insideLeft' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '8px',
                }}
                formatter={(value: number) => [`${value.toFixed(1)}L`, 'Water']}
              />
              <Bar dataKey="amount" fill="#06b6d4" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">Today's Log</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {todayLogs.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No water logged yet today. Start tracking your hydration!
            </div>
          ) : (
            todayLogs.map((log) => (
              <div key={log.id} className="p-4 hover:bg-gray-50 transition flex items-center justify-between">
                <div className="flex items-center">
                  <div className="bg-cyan-100 p-2 rounded-lg mr-3">
                    <Droplet className="w-5 h-5 text-cyan-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-800">{log.amount_ml}ml</div>
                    <div className="text-sm text-gray-500">
                      {new Date(log.logged_at).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
                <div className="text-cyan-600 font-medium">
                  +{(log.amount_ml / 1000).toFixed(2)}L
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
