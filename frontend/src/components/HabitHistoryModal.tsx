import React, { useEffect, useState } from 'react';
import type { Habit, CheckIn } from '../types';
import { fetchHabitHistory, deleteCheckIn } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatInTimezone } from '../utils/timezones';
import { History, X, Trash2, Calendar, Clock, AlertCircle } from 'lucide-react';

interface HabitHistoryModalProps {
    habit: Habit;
    onClose: () => void;
    onCheckinRemoved?: () => void;
}

export const HabitHistoryModal: React.FC<HabitHistoryModalProps> = ({
    habit,
    onClose,
    onCheckinRemoved,
}) => {
    const { user } = useAuth();
    const timezone = user?.timezone || 'Asia/Kolkata';

    const [history, setHistory] = useState<CheckIn[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [deletingDate, setDeletingDate] = useState<string | null>(null);

    useEffect(() => {
        const loadHistory = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await fetchHabitHistory(habit.id);
                if (res.success) {
                    setHistory(res.data.checkIns);
                }
            } catch (err) {
                const errorMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to load check-in history';
                setError(errorMsg);
            } finally {
                setLoading(false);
            }
        };

        loadHistory();
    }, [habit.id]);

    const handleDelete = async (localDate: string) => {
        if (!confirm(`Are you sure you want to remove the check-in for ${localDate}?`)) return;

        setDeletingDate(localDate);
        try {
            const res = await deleteCheckIn(habit.id, localDate);
            if (res.success) {
                setHistory((prev) => prev.filter((ci) => ci.localDate !== localDate));
                if (onCheckinRemoved) onCheckinRemoved();
            }
        } catch (err) {
            const errorMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to delete check-in';
            alert(errorMsg);
        } finally {
            setDeletingDate(null);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-100 overflow-hidden">
                
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                            <History className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900">Check-in History</h3>
                            <p className="text-xs text-slate-500 truncate max-w-[280px] sm:max-w-md">
                                &ldquo;{habit.name}&rdquo; &bull; Timezone: <span className="text-indigo-600 font-medium">{timezone}</span>
                            </p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                    {error && (
                        <div className="flex items-center p-3 text-sm text-rose-700 bg-rose-50 rounded-xl border border-rose-200">
                            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {loading ? (
                        <div className="text-center py-12 text-slate-400 text-sm">
                            Loading history...
                        </div>
                    ) : history.length === 0 ? (
                        <div className="text-center py-12">
                            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                            <p className="text-sm font-medium text-slate-600">No check-ins recorded yet</p>
                            <p className="text-xs text-slate-400 mt-1">Check in for today or backfill past dates to start your streak!</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-2">
                                <span>LOCAL CALENDAR DAY</span>
                                <span>LOCAL TIME & UTC RECORDED TIME</span>
                            </div>

                            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                                {history.map((checkIn) => (
                                    <div
                                        key={checkIn.id}
                                        className="p-3.5 flex items-center justify-between hover:bg-slate-50 transition-colors bg-white"
                                    >
                                        <div className="flex items-center space-x-3">
                                            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0" />
                                            <div>
                                                <div className="font-mono text-sm font-bold text-slate-800">
                                                    {checkIn.localDate}
                                                </div>
                                                {checkIn.note && (
                                                    <div className="text-xs text-slate-500 italic mt-0.5">
                                                        &ldquo;{checkIn.note}&rdquo;
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-4 text-right">
                                            <div>
                                                <div className="text-xs font-medium text-slate-700 flex items-center justify-end gap-1">
                                                    <Clock className="w-3 h-3 text-slate-400" />
                                                    {formatInTimezone(checkIn.createdAt, timezone)}
                                                </div>
                                                <div className="text-[11px] text-slate-400 font-mono">
                                                    UTC: {new Date(checkIn.createdAt).toISOString().replace('T', ' ').substring(0, 19)}Z
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleDelete(checkIn.localDate)}
                                                disabled={deletingDate === checkIn.localDate}
                                                className="text-slate-300 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                                                title="Remove check-in"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Total check-ins: <strong className="text-slate-800">{history.length}</strong></span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-xl transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};