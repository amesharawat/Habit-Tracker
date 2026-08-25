import React, { useState } from 'react';
import type { Habit } from '../types';
import { backfillCheckIn } from '../services/api';
import { getTodayDateString } from '../utils/timezones';
import { useAuth } from '../context/AuthContext';
import { Calendar, X, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';

interface BackfillModalProps {
  habit: Habit;
  onClose: () => void;
  onSuccess: (updatedHabitData: unknown) => void;
}

export const BackfillModal: React.FC<BackfillModalProps> = ({ habit, onClose, onSuccess }) => {
  const { user } = useAuth();
  const timezone = user?.timezone || 'Asia/Kolkata';
  const todayLocalDate = getTodayDateString(timezone);

  const [date, setDate] = useState(todayLocalDate);
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) {
      setError('Please choose a valid local date.');
      return;
    }

    if (date > todayLocalDate) {
      setError(`Cannot backfill a future date (${date}). Today is ${todayLocalDate} in ${timezone}.`);
      return;
    }

    if (date < habit.localCreationDate) {
      setError(`Cannot backfill before habit creation date (${habit.localCreationDate}).`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await backfillCheckIn(habit.id, date, note.trim() || undefined);
      if (res.success) {
        onSuccess(res.data);
        onClose();
      }
    } catch (err) {
      const errorMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to backfill check-in';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-100 overflow-hidden">
        
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Backfill Past Check-in</h3>
              <p className="text-xs text-slate-500 truncate max-w-[240px]">for &ldquo;{habit.name}&rdquo;</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            {error && (
              <div className="flex items-start p-3 text-sm text-rose-700 bg-rose-50 rounded-xl border border-rose-200">
                <AlertCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600">
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span>Timezone: <strong className="text-slate-800">{timezone}</strong></span>
              </div>
              <div>
                <span>Today: <strong className="text-indigo-600">{todayLocalDate}</strong></span>
              </div>
            </div>

            <div>
              <label htmlFor="backfill-date" className="block text-sm font-medium text-slate-700 mb-1">
                Select Local Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="backfill-date"
                type="date"
                required
                min={habit.localCreationDate}
                max={todayLocalDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all font-mono"
              />
              <p className="mt-1.5 text-xs text-slate-400">
                Allowed range: {habit.localCreationDate} to {todayLocalDate}
              </p>
            </div>

            <div>
              <label htmlFor="backfill-note" className="block text-sm font-medium text-slate-700 mb-1">
                Note <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                id="backfill-note"
                type="text"
                maxLength={200}
                placeholder="e.g. Backfilled missed morning routine"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
              />
            </div>
          </div>

          <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !date}
              className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-sm transition-all flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              {loading ? 'Logging...' : 'Log Past Check-in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};