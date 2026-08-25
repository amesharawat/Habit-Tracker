import React, { useState } from 'react';
import type { Habit } from '../types';
import { checkInToday, deleteHabit } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getTodayDateString, shiftDateString } from '../utils/timezones';
import { BackfillModal } from './BackfillModal';
import { HabitHistoryModal } from './HabitHistoryModal';
import {
  Flame,
  Trophy,
  CheckCircle2,
  CalendarPlus,
  History,
  Trash2,
  Calendar,
  AlertCircle,
} from 'lucide-react';

interface HabitCardProps {
  habit: Habit;
  onUpdated: () => void;
  onDeleted: (id: string) => void;
}

export const HabitCard: React.FC<HabitCardProps> = ({
  habit,
  onUpdated,
  onDeleted,
}) => {
  const { user } = useAuth();
  const timezone = user?.timezone || 'Asia/Kolkata';

  const [showBackfill, setShowBackfill] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleCheckInToday = async () => {
    if (habit.isCompletedToday || checkingIn) return;

    setCheckingIn(true);
    setActionError(null);
    try {
      const res = await checkInToday(habit.id);
      if (res.success) {
        onUpdated();
      }
    } catch (err) {
      const errorMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to check in';
      setActionError(errorMsg);
    } finally {
      setCheckingIn(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${habit.name}"? This action cannot be undone.`)) return;

    setDeleting(true);
    try {
      const res = await deleteHabit(habit.id);
      if (res.success) {
        onDeleted(habit.id);
      }
    } catch (err) {
      const errorMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to delete habit';
      alert(errorMsg);
      setDeleting(false);
    }
  };

  const getRecentDaysStatus = () => {
    const days = [];
    const checkInDatesSet = new Set(habit.recentCheckIns?.map((c) => c.localDate) || []);
    const todayLocalDate = getTodayDateString(timezone);

    for (let i = 6; i >= 0; i--) {
      const iso = shiftDateString(todayLocalDate, -i);
      const isDone = checkInDatesSet.has(iso);
      
      const [year, month, day] = iso.split('-').map(Number);
      const dateObj = new Date(Date.UTC(year, month - 1, day));
      const dayLabel = dateObj.toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' });

      days.push({ iso, isDone, dayLabel, isToday: i === 0 });
    }
    return days;
  };

  const recentDays = getRecentDaysStatus();

  return (
    <>
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between relative">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate" title={habit.name}>
                {habit.name}
              </h3>
              {habit.description && (
                <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 mt-1">
                  {habit.description}
                </p>
              )}
            </div>

            <button
              onClick={handleDelete}
              disabled={deleting}
              className="text-slate-300 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors flex-shrink-0"
              title="Delete habit"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center text-[11px] text-slate-400 mt-2 gap-1 font-mono">
            <Calendar className="w-3 h-3 text-slate-300" />
            <span>Created {habit.localCreationDate}</span>
          </div>

          {actionError && (
            <div className="mt-3 flex items-center p-2 text-xs text-rose-700 bg-rose-50 rounded-lg border border-rose-200">
              <AlertCircle className="w-3.5 h-3.5 mr-1.5 flex-shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 mt-4">
            <div className={`p-3 rounded-xl border flex items-center space-x-3 transition-colors ${habit.currentStreak > 0
                ? 'bg-amber-50/70 border-amber-200/80 text-amber-900'
                : 'bg-slate-50 border-slate-200/70 text-slate-600'
              }`}>
              <div className={`p-2 rounded-lg ${habit.currentStreak > 0 ? 'bg-amber-100 text-amber-600' : 'bg-slate-200 text-slate-400'
                }`}>
                <Flame className={`w-5 h-5 ${habit.currentStreak > 0 ? 'fill-amber-500 text-amber-500 animate-flame' : ''}`} />
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight">
                  {habit.currentStreak} <span className="text-xs font-semibold uppercase">{habit.currentStreak === 1 ? 'day' : 'days'}</span>
                </div>
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Current Streak
                </div>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 text-indigo-950 flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-indigo-100 text-indigo-600">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-extrabold tracking-tight">
                  {habit.longestStreak} <span className="text-xs font-semibold uppercase">{habit.longestStreak === 1 ? 'day' : 'days'}</span>
                </div>
                <div className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                  Longest Streak
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium mb-1.5">
              <span>Last 7 Days</span>
              <span>{habit.totalCheckIns} Total Logs</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              {recentDays.map((day, idx) => (
                <div key={idx} className="flex flex-col items-center flex-1">
                  <div
                    title={`${day.iso}: ${day.isDone ? 'Completed' : 'Not logged'}`}
                    className={`w-full h-2.5 rounded-full transition-all ${day.isDone
                        ? 'bg-emerald-500 shadow-sm shadow-emerald-200'
                        : day.isToday
                          ? 'bg-slate-200 border-2 border-indigo-400'
                          : 'bg-slate-200'
                      }`}
                  />
                  <span className="text-[10px] text-slate-400 font-medium mt-1 uppercase">
                    {day.dayLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            onClick={handleCheckInToday}
            disabled={habit.isCompletedToday || checkingIn}
            className={`w-full sm:w-auto flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold flex items-center justify-center space-x-2 transition-all ${habit.isCompletedToday
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm hover:shadow active:scale-[0.98]'
              }`}
          >
            <CheckCircle2 className={`w-4 h-4 ${habit.isCompletedToday ? 'text-emerald-600 fill-emerald-100' : 'text-white'}`} />
            <span>{habit.isCompletedToday ? 'Completed Today ✓' : checkingIn ? 'Checking In...' : 'Check in for Today'}</span>
          </button>

          <div className="flex items-center space-x-1.5 justify-end">
            <button
              onClick={() => setShowBackfill(true)}
              className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all text-xs font-medium flex items-center gap-1"
              title="Backfill a past missed date"
            >
              <CalendarPlus className="w-4 h-4" />
              <span className="hidden sm:inline">Backfill</span>
            </button>

            <button
              onClick={() => setShowHistory(true)}
              className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl transition-all text-xs font-medium flex items-center gap-1"
              title="View full check-in history"
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">History</span>
            </button>
          </div>
        </div>
      </div>

      {showBackfill && (
        <BackfillModal
          habit={habit}
          onClose={() => setShowBackfill(false)}
          onSuccess={() => onUpdated()}
        />
      )}

      {showHistory && (
        <HabitHistoryModal
          habit={habit}
          onClose={() => setShowHistory(false)}
          onCheckinRemoved={() => onUpdated()}
        />
      )}
    </>
  );
};