import { useState, useEffect } from 'react';
import { Plus, TrendingDown, TrendingUp, Target, X } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface WeightLog {
  id: string;
  weight_kg: number;
  bmi: number | null;
  logged_at: string;
}

interface UserProfile {
  height_cm: number;
  target_weight_kg: number | null;
  weekly_weight_goal_kg: number;
}

export function Weight() {
  const { user } = useAuth();
  const [weightLogs, setWeightLogs] = useState<WeightLog[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [newWeight, setNewWeight] = useState('');
  const [settings, setSettings] = useState({
    height_cm: 170,
    target_weight_kg: 70,
    weekly_weight_goal_kg: 0.5,
  });

  useEffect(() => {
    if (user) {
      loadWeightData();
      loadProfile();
    }
  }, [user]);

  const loadWeightData = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('weight_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('logged_at', { ascending: true });

    if (data) {
      setWeightLogs(data);
    }
  };

  const loadProfile = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('user_profiles')
      .select('height_cm, target_weight_kg, weekly_weight_goal_kg')
      .eq('id', user.id)
      .maybeSingle();

    if (data) {
      setProfile(data);
      setSettings({
        height_cm: data.height_cm,
        target_weight_kg: data.target_weight_kg || 70,
        weekly_weight_goal_kg: data.weekly_weight_goal_kg,
      });
    }
  };

  const calculateBMI = (weightKg: number, heightCm: number) => {
    const heightM = heightCm / 100;
    return weightKg / (heightM * heightM);
  };

  const handleAddWeight = async () => {
    if (!user || !newWeight || !profile) return;

    const weight = parseFloat(newWeight);
    const bmi = calculateBMI(weight, profile.height_cm);

    await supabase.from('weight_logs').insert({
      user_id: user.id,
      weight_kg: weight,
      bmi: bmi,
    });

    setNewWeight('');
    setShowAddModal(false);
    loadWeightData();
  };

  const handleSaveSettings = async () => {
    if (!user) return;

    await supabase
      .from('user_profiles')
      .update({
        height_cm: settings.height_cm,
        target_weight_kg: settings.target_weight_kg,
        weekly_weight_goal_kg: settings.weekly_weight_goal_kg,
        updated_at: new Date().toISOString(),
      })
      .eq('id', user.id);

    setShowSettingsModal(false);
    loadProfile();
  };

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { label: 'Underweight', color: 'text-blue-600' };
    if (bmi < 25) return { label: 'Healthy', color: 'text-emerald-600' };
    if (bmi < 30) return { label: 'Overweight', color: 'text-yellow-600' };
    return { label: 'Obese', color: 'text-red-600' };
  };

  const currentWeight = weightLogs.length > 0 ? weightLogs[weightLogs.length - 1] : null;
  const previousWeight = weightLogs.length > 1 ? weightLogs[weightLogs.length - 2] : null;
  const weightChange = currentWeight && previousWeight
    ? currentWeight.weight_kg - previousWeight.weight_kg
    : 0;

  const chartData = weightLogs.map((log) => ({
    date: new Date(log.logged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    weight: log.weight_kg,
    bmi: log.bmi,
  }));

  const weeksToGoal = profile && currentWeight && profile.target_weight_kg
    ? Math.abs(currentWeight.weight_kg - profile.target_weight_kg) / profile.weekly_weight_goal_kg
    : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Weight & BMI Tracker</h1>
          <p className="text-gray-600">Monitor your weight and body composition</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowSettingsModal(true)}
            className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-4 py-3 rounded-lg font-medium transition"
          >
            Settings
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-medium flex items-center transition"
          >
            <Plus className="w-5 h-5 mr-2" />
            Log Weight
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Current Weight</h3>
          <div className="text-3xl font-bold text-gray-800 mb-2">
            {currentWeight ? `${currentWeight.weight_kg.toFixed(1)} kg` : 'N/A'}
          </div>
          {weightChange !== 0 && (
            <div className={`flex items-center text-sm ${weightChange < 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              {weightChange < 0 ? <TrendingDown className="w-4 h-4 mr-1" /> : <TrendingUp className="w-4 h-4 mr-1" />}
              {Math.abs(weightChange).toFixed(1)} kg
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Current BMI</h3>
          <div className="text-3xl font-bold text-gray-800 mb-2">
            {currentWeight?.bmi ? currentWeight.bmi.toFixed(1) : 'N/A'}
          </div>
          {currentWeight?.bmi && (
            <div className={`text-sm font-medium ${getBMICategory(currentWeight.bmi).color}`}>
              {getBMICategory(currentWeight.bmi).label}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-sm font-medium text-gray-600 mb-2">Target Weight</h3>
          <div className="text-3xl font-bold text-gray-800 mb-2">
            {profile?.target_weight_kg ? `${profile.target_weight_kg.toFixed(1)} kg` : 'Not Set'}
          </div>
          {weeksToGoal && (
            <div className="text-sm text-gray-600">
              ~{Math.ceil(weeksToGoal)} weeks to goal
            </div>
          )}
        </div>
      </div>

      {profile && profile.target_weight_kg && currentWeight && (
        <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-xl p-6 mb-8">
          <div className="flex items-start">
            <Target className="w-6 h-6 text-emerald-600 mr-3 mt-1" />
            <div className="flex-1">
              <h3 className="font-semibold text-emerald-900 mb-2">Weight Loss Plan</h3>
              <div className="space-y-2 text-sm text-emerald-800">
                <p>
                  <strong>Current:</strong> {currentWeight.weight_kg.toFixed(1)} kg →{' '}
                  <strong>Target:</strong> {profile.target_weight_kg.toFixed(1)} kg
                </p>
                <p>
                  <strong>To Lose:</strong> {(currentWeight.weight_kg - profile.target_weight_kg).toFixed(1)} kg
                </p>
                <p>
                  <strong>Weekly Goal:</strong> {profile.weekly_weight_goal_kg} kg/week
                </p>
                <p>
                  <strong>Estimated Time:</strong> {weeksToGoal ? Math.ceil(weeksToGoal) : 0} weeks (
                  {weeksToGoal ? Math.ceil(weeksToGoal / 4) : 0} months)
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {chartData.length > 1 && (
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Weight Progress</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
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
                dataKey="weight"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ fill: '#10b981', r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {chartData.length > 1 && (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">BMI Progress</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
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
                dataKey="bmi"
                stroke="#3b82f6"
                strokeWidth={3}
                dot={{ fill: '#3b82f6', r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-blue-400 rounded-full mr-2"></div>
              <span className="text-gray-600">Underweight: &lt;18.5</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-emerald-400 rounded-full mr-2"></div>
              <span className="text-gray-600">Healthy: 18.5-24.9</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-yellow-400 rounded-full mr-2"></div>
              <span className="text-gray-600">Overweight: 25-29.9</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-red-400 rounded-full mr-2"></div>
              <span className="text-gray-600">Obese: ≥30</span>
            </div>
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Log Weight</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                placeholder="e.g., 70.5"
              />
            </div>

            <button
              onClick={handleAddWeight}
              disabled={!newWeight}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Log Weight
            </button>
          </div>
        </div>
      )}

      {showSettingsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Settings</h2>
              <button onClick={() => setShowSettingsModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Height (cm)</label>
                <input
                  type="number"
                  value={settings.height_cm}
                  onChange={(e) => setSettings({ ...settings, height_cm: parseFloat(e.target.value) || 170 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Target Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={settings.target_weight_kg}
                  onChange={(e) => setSettings({ ...settings, target_weight_kg: parseFloat(e.target.value) || 70 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Weekly Weight Goal (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={settings.weekly_weight_goal_kg}
                  onChange={(e) => setSettings({ ...settings, weekly_weight_goal_kg: parseFloat(e.target.value) || 0.5 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                />
              </div>
            </div>

            <button
              onClick={handleSaveSettings}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg font-medium transition"
            >
              Save Settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
