import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { updateUserTimezone } from '../services/api';
import { IANA_TIMEZONES } from '../utils/timezones';
import { Globe, X, Check, Search, AlertCircle } from 'lucide-react';

interface TimezoneModalProps {
    onClose: () => void;
    onSuccess?: () => void;
}

export const TimezoneModal: React.FC<TimezoneModalProps> = ({ onClose, onSuccess }) => {
    const { user, updateUserTimezoneState } = useAuth();
    const [selectedTz, setSelectedTz] = useState(user?.timezone || 'Asia/Kolkata');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const filteredTimezones = IANA_TIMEZONES.filter((tz) =>
        tz.toLowerCase().includes(search.toLowerCase())
    );

    const handleSave = async () => {
        if (selectedTz === user?.timezone) {
            onClose();
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const res = await updateUserTimezone(selectedTz);
            if (res.success) {
                updateUserTimezoneState(selectedTz);
                if (onSuccess) onSuccess();
                onClose();
            }
        } catch (err) {
            const errorMsg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to update timezone';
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
                        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                            <Globe className="w-5 h-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900">Change Timezone</h3>
                            <p className="text-xs text-slate-500"> Your local day is based on this timezone</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="p-6 space-y-4">
                    {error && (
                        <div className="flex items-center p-3 text-sm text-rose-700 bg-rose-50 rounded-xl border border-rose-200">
                            <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Search timezone (e.g. Kolkata, New_York)..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all"
                        />
                    </div>

                    <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                        {filteredTimezones.length === 0 ? (
                            <div className="text-center py-6 text-sm text-slate-400">
                                No matching timezones found
                            </div>
                        ) : (
                            filteredTimezones.map((tz) => {
                                const isSelected = selectedTz === tz;
                                return (
                                    <button
                                        key={tz}
                                        type="button"
                                        onClick={() => setSelectedTz(tz)}
                                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${isSelected
                                                ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                                                : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                                            }`}
                                    >
                                        <span>{tz}</span>
                                        {isSelected && <Check className="w-4 h-4 text-indigo-600" />}
                                    </button>
                                );
                            })
                        )}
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
                        type="button"
                        onClick={handleSave}
                        disabled={loading}
                        className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-sm transition-all"
                    >
                        {loading ? 'Saving...' : 'Update Timezone'}
                    </button>
                </div>
            </div>
        </div>
    );
};