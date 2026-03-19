import { useState, useEffect } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

interface FoodItem {
  id: string;
  name: string;
  serving_size: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  fiber_g: number;
  sugar_g: number;
  sodium_mg: number;
  is_preset: boolean;
}

interface MealLog {
  id: string;
  meal_name: string;
  meal_type: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fats_g: number;
  logged_at: string;
}

export function Meals() {
  const { user } = useAuth();
  const [showAddModal, setShowAddModal] = useState(false);
  const [addMode, setAddMode] = useState<'preset' | 'custom'>('preset');
  const [foodItems, setFoodItems] = useState<FoodItem[]>([]);
  const [mealLogs, setMealLogs] = useState<MealLog[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [servings, setServings] = useState(1);
  const [mealType, setMealType] = useState('breakfast');
  const [customFood, setCustomFood] = useState({
    name: '',
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fats_g: 0,
    fiber_g: 0,
    sugar_g: 0,
    sodium_mg: 0,
  });

  useEffect(() => {
    if (user) {
      loadFoodItems();
      loadTodayMeals();
    }
  }, [user]);

  const loadFoodItems = async () => {
    const { data } = await supabase
      .from('food_items')
      .select('*')
      .order('name');

    if (data) {
      setFoodItems(data);
    }
  };

  const loadTodayMeals = async () => {
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('meal_logs')
      .select('*')
      .eq('user_id', user.id)
      .gte('logged_at', `${today}T00:00:00`)
      .lte('logged_at', `${today}T23:59:59`)
      .order('logged_at', { ascending: false });

    if (data) {
      setMealLogs(data);
    }
  };

  const handleAddMeal = async () => {
    if (!user) return;

    if (addMode === 'preset' && selectedFood) {
      await supabase.from('meal_logs').insert({
        user_id: user.id,
        food_item_id: selectedFood.id,
        meal_name: selectedFood.name,
        meal_type: mealType,
        serving_multiplier: servings,
        calories: selectedFood.calories * servings,
        protein_g: selectedFood.protein_g * servings,
        carbs_g: selectedFood.carbs_g * servings,
        fats_g: selectedFood.fats_g * servings,
        fiber_g: selectedFood.fiber_g * servings,
        sugar_g: selectedFood.sugar_g * servings,
        sodium_mg: selectedFood.sodium_mg * servings,
      });
    } else if (addMode === 'custom') {
      // 1. FIRST: Save this new food to the user's personal database menu
      const { data: newFood } = await supabase
        .from('food_items')
        .insert({
          user_id: user.id,
          name: customFood.name,
          serving_size: '1 custom serving',
          calories: customFood.calories,
          protein_g: customFood.protein_g,
          carbs_g: customFood.carbs_g,
          fats_g: customFood.fats_g,
          fiber_g: customFood.fiber_g,
          sugar_g: customFood.sugar_g,
          sodium_mg: customFood.sodium_mg,
          is_preset: false // This tells Supabase to ONLY show it to this specific user!
        })
        .select()
        .single();

      // 2. SECOND: Log the actual meal for today
      await supabase.from('meal_logs').insert({
        user_id: user.id,
        food_item_id: newFood?.id || null, // Connects the log to the new food item
        meal_name: customFood.name,
        meal_type: mealType,
        serving_multiplier: 1,
        calories: customFood.calories,
        protein_g: customFood.protein_g,
        carbs_g: customFood.carbs_g,
        fats_g: customFood.fats_g,
        fiber_g: customFood.fiber_g,
        sugar_g: customFood.sugar_g,
        sodium_mg: customFood.sodium_mg,
      });
      
      // 3. THIRD: Refresh the food menu so the new item appears instantly
      loadFoodItems();
    }

    setShowAddModal(false);
    setSelectedFood(null);
    setServings(1);
    setCustomFood({
      name: '',
      calories: 0,
      protein_g: 0,
      carbs_g: 0,
      fats_g: 0,
      fiber_g: 0,
      sugar_g: 0,
      sodium_mg: 0,
    });
    loadTodayMeals();
  };

  const handleDeleteMeal = async (id: string) => {
    await supabase.from('meal_logs').delete().eq('id', id);
    loadTodayMeals();
  };

  const filteredFoods = foodItems.filter(food =>
    food.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalNutrients = mealLogs.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein_g,
      carbs: acc.carbs + meal.carbs_g,
      fats: acc.fats + meal.fats_g,
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Meal Tracker</h1>
          <p className="text-gray-600">Log your meals and track nutrients</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-lg font-medium flex items-center transition"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Meal
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 mb-8 border border-gray-100">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Today's Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-orange-600">{totalNutrients.calories}</div>
            <div className="text-sm text-gray-600 mt-1">Calories</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600">{totalNutrients.protein.toFixed(0)}g</div>
            <div className="text-sm text-gray-600 mt-1">Protein</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600">{totalNutrients.carbs.toFixed(0)}g</div>
            <div className="text-sm text-gray-600 mt-1">Carbs</div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-yellow-600">{totalNutrients.fats.toFixed(0)}g</div>
            <div className="text-sm text-gray-600 mt-1">Fats</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-800">Today's Meals</h2>
        </div>
        <div className="divide-y divide-gray-100">
          {mealLogs.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No meals logged yet today. Start by adding your first meal!
            </div>
          ) : (
            mealLogs.map((meal) => (
              <div key={meal.id} className="p-6 hover:bg-gray-50 transition">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-gray-800">{meal.meal_name}</h3>
                      <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded">
                        {meal.meal_type}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div>
                        <span className="text-gray-500">Calories:</span>
                        <span className="ml-1 font-medium">{meal.calories}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Protein:</span>
                        <span className="ml-1 font-medium">{meal.protein_g.toFixed(1)}g</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Carbs:</span>
                        <span className="ml-1 font-medium">{meal.carbs_g.toFixed(1)}g</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Fats:</span>
                        <span className="ml-1 font-medium">{meal.fats_g.toFixed(1)}g</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteMeal(meal.id)}
                    className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-6 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Add Meal</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-500 hover:text-gray-700">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              <div className="flex gap-4 mb-6">
                <button
                  onClick={() => setAddMode('preset')}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
                    addMode === 'preset'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Food Menu
                </button>
                <button
                  onClick={() => setAddMode('custom')}
                  className={`flex-1 py-2 px-4 rounded-lg font-medium transition ${
                    addMode === 'custom'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Custom Entry
                </button>
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Meal Type</label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                >
                  <option value="breakfast">Breakfast</option>
                  <option value="lunch">Lunch</option>
                  <option value="dinner">Dinner</option>
                  <option value="snack">Snack</option>
                </select>
              </div>

              {addMode === 'preset' ? (
                <>
                  <div className="mb-6">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="text"
                        placeholder="Search foods..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                    </div>
                  </div>

                  <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg mb-6">
                    {filteredFoods.map((food) => (
                      <button
                        key={food.id}
                        onClick={() => setSelectedFood(food)}
                        className={`w-full text-left p-4 hover:bg-gray-50 transition border-b border-gray-100 last:border-b-0 ${
                          selectedFood?.id === food.id ? 'bg-emerald-50' : ''
                        }`}
                      >
                        <div className="font-medium text-gray-800">{food.name}</div>
                        <div className="text-sm text-gray-600 mt-1">
                          {food.serving_size} - {food.calories} cal
                        </div>
                      </button>
                    ))}
                  </div>

                  {selectedFood && (
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">Servings</label>
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={servings}
                        onChange={(e) => setServings(parseFloat(e.target.value))}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div>Calories: <span className="font-medium">{(selectedFood.calories * servings).toFixed(0)}</span></div>
                          <div>Protein: <span className="font-medium">{(selectedFood.protein_g * servings).toFixed(1)}g</span></div>
                          <div>Carbs: <span className="font-medium">{(selectedFood.carbs_g * servings).toFixed(1)}g</span></div>
                          <div>Fats: <span className="font-medium">{(selectedFood.fats_g * servings).toFixed(1)}g</span></div>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Food Name</label>
                    <input
                      type="text"
                      value={customFood.name}
                      onChange={(e) => setCustomFood({ ...customFood, name: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Calories</label>
                      <input
                        type="number"
                        value={customFood.calories}
                        onChange={(e) => setCustomFood({ ...customFood, calories: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Protein (g)</label>
                      <input
                        type="number"
                        value={customFood.protein_g}
                        onChange={(e) => setCustomFood({ ...customFood, protein_g: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Carbs (g)</label>
                      <input
                        type="number"
                        value={customFood.carbs_g}
                        onChange={(e) => setCustomFood({ ...customFood, carbs_g: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Fats (g)</label>
                      <input
                        type="number"
                        value={customFood.fats_g}
                        onChange={(e) => setCustomFood({ ...customFood, fats_g: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Fiber (g)</label>
                      <input
                        type="number"
                        value={customFood.fiber_g}
                        onChange={(e) => setCustomFood({ ...customFood, fiber_g: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Sugar (g)</label>
                      <input
                        type="number"
                        value={customFood.sugar_g}
                        onChange={(e) => setCustomFood({ ...customFood, sugar_g: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Sodium (mg)</label>
                      <input
                        type="number"
                        value={customFood.sodium_mg}
                        onChange={(e) => setCustomFood({ ...customFood, sodium_mg: parseFloat(e.target.value) || 0 })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={handleAddMeal}
                disabled={addMode === 'preset' ? !selectedFood : !customFood.name}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Add Meal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
