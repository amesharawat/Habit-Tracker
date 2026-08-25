import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Globe, LogOut, Flame } from 'lucide-react';
import { TimezoneModal } from './TimezoneModal';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const [showTzModal, setShowTzModal] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-white shadow-md shadow-indigo-200">
                <Flame className="w-6 h-6 animate-flame text-amber-300 fill-amber-300" />
              </div>
              <div>
                <span className="font-bold text-xl tracking-tight text-slate-900">
                  HabitPulse
                </span>
              </div>
            </div>

            {user && (
              <div className="flex items-center space-x-3 sm:space-x-4">
                <button
                  onClick={() => setShowTzModal(true)}
                  className="flex items-center space-x-1.5 text-xs sm:text-sm font-medium bg-slate-100 hover:bg-slate-200/80 text-slate-700 px-3 py-1.5 rounded-lg transition-colors border border-slate-200"
                  title="Click to change your local timezone"
                >
                  <Globe className="w-4 h-4 text-indigo-600" />
                  <span className="max-w-[120px] sm:max-w-[180px] truncate">{user.timezone}</span>
                </button>

                <div className="hidden md:flex flex-col text-right">
                  <span className="text-xs font-medium text-slate-900">{user.email}</span>
                </div>

                <button
                  onClick={logout}
                  className="inline-flex items-center text-xs sm:text-sm text-slate-500 hover:text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition-colors"
                  title="Sign out"
                >
                  <LogOut className="w-4 h-4 mr-1" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {showTzModal && <TimezoneModal onClose={() => setShowTzModal(false)} />}
    </>
  );
};