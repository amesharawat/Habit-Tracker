import React, { useEffect, useState } from 'react';
import type { Habit } from '../types';
import { fetchHabits } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { HabitCard } from '../components/HabitCard';
import { CreateHabitModal } from '../components/CreateHabitModal';
import { getTodayDateString } from '../utils/timezones';
import {
  Plus,
  Flame,
  Trophy,
  CheckCircle2,
  ListTodo,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const timezone = user?.timezone || 'Asia/Kolkata';

  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const todayLocalDate = getTodayDateString(timezone);

  useEffect(() => {
    let isMounted = true;

    async function fetchInitialHabits() {
      try {
        const res = await fetchHabits();
        if (res.success && isMounted) {
          setHabits(res.data.habits);
        }
      } catch (err) {
        if (isMounted) {
          const errorMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to load habits';
          setError(errorMsg);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchInitialHabits();

    return () => {
      isMounted = false;
    };
  }, [user?.timezone]);

  const loadHabits = async () => {
    try {
      const res = await fetchHabits();
      if (res.success) {
        setHabits(res.data.habits);
      }
    } catch (err) {
      const errorMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to load habits';
      setError(errorMsg);
    }
  };

  const totalHabits = habits.length;
  const completedTodayCount = habits.filter((h) => h.isCompletedToday).length;
  const activeStreaksCount = habits.filter((h) => h.currentStreak > 0).length;
  const bestAllTimeStreak = habits.reduce((max, h) => Math.max(max, h.longestStreak), 0);

  const filteredHabits = habits.filter((h) => {
    if (filter === 'pending') return !h.isCompletedToday;
    if (filter === 'completed') return h.isCompletedToday;
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            Daily Habits
            <span className="text-sm font-normal text-slate-500 hidden sm:inline">
              &bull; Local Day: <strong className="text-indigo-600 font-mono">{todayLocalDate}</strong>
            </span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Stay consistent and build your daily habits.
          </p>
        </div>

        <div className="flex items-center space-x-3">
          
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white font-semibold text-sm rounded-xl shadow-md shadow-indigo-200 transition-all flex items-center space-x-2"
          >
            <Plus className="w-4 h-4" />
            <span>New Habit</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <ListTodo className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{totalHabits}</div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Habits</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">
              {completedTodayCount} <span className="text-xs font-normal text-slate-400">/ {totalHabits}</span>
            </div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Done Today</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-amber-50 text-amber-600 rounded-xl">
            <Flame className="w-6 h-6 fill-amber-500 text-amber-500 animate-flame" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">{activeStreaksCount}</div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Streaks</div>
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3.5">
          <div className="p-3 bg-violet-50 text-violet-600 rounded-xl">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900">
              {bestAllTimeStreak} <span className="text-xs font-semibold text-slate-400">days</span>
            </div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Longest Streak</div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-6 pb-2 border-b border-slate-200">
        <div className="flex space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${filter === 'all'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            All ({totalHabits})
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${filter === 'pending'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            Pending ({totalHabits - completedTodayCount})
          </button>
          <button
            onClick={() => setFilter('completed')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${filter === 'completed'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
          >
            Completed ({completedTodayCount})
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center p-4 text-sm text-rose-700 bg-rose-50 rounded-2xl border border-rose-200">
          <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading && habits.length === 0 ? (
        <div className="text-center py-20">
          <div className="inline-block w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3"></div>
          <p className="text-sm font-medium text-slate-500">Loading your habits...</p>
        </div>
      ) : filteredHabits.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 sm:p-16 text-center border border-slate-200 shadow-sm max-w-xl mx-auto my-6">
          <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">
            {filter === 'all'
              ? 'No habits created yet'
              : filter === 'pending'
                ? 'All habits completed for today!'
                : 'No habits completed yet today'}
          </h3>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
            {filter === 'all'
              ? 'Start small: create a daily habit like drinking water, reading, or meditating to build an unbroken streak.'
              : filter === 'pending'
                ? 'Great job! You have logged all your active habits for today.'
                : 'Click "Check in for Today" on any habit card to log your daily progress.'}
          </p>
          {filter === 'all' && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="mt-6 inline-flex items-center space-x-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-md transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Habit</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredHabits.map((habit) => (
            <HabitCard
              key={habit.id}
              habit={habit}
              onUpdated={loadHabits}
              onDeleted={(id) => setHabits((prev) => prev.filter((h) => h.id !== id))}
            />
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateHabitModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => loadHabits()}
        />
      )}
    </div>
  );
};