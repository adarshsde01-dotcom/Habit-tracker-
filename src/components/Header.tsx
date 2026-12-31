import React from 'react';
import { LogIn, LogOut, Cloud } from 'lucide-react';
import { AppView } from '../types/habit';
import { useHabitStore } from '../context/HabitContext';
import { formatLongDate } from '../utils/dateUtils';

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'tasks', label: 'Tasks' },
  { id: 'hydration', label: 'Hydration' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'sleep', label: 'Sleep' },
  { id: 'workouts', label: 'Workouts' },
  { id: 'finance', label: 'Finance' },
];

interface HeaderProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
}

export function Header({ activeView, onChangeView }: HeaderProps) {
  const {
    user,
    authReady,
    selectedDateKey,
    todayKey,
    setSelectedDateKey,
    signInWithGoogle,
    signOutUser,
    isSyncing,
  } = useHabitStore();

  const isViewingToday = selectedDateKey === todayKey;

  return (
    <header className="w-full pt-8 pb-5 px-4 sm:px-6 lg:px-8">
      <div className="max-w-[1440px] mx-auto">
        {/* Top utility row: quiet date on left, account sync on right */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 text-xs text-[#A99A8D] min-w-0">
            <span className="truncate">{formatLongDate(selectedDateKey)}</span>
            {!isViewingToday && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedDateKey(todayKey)}
                  className="text-[#C69367] hover:text-[#F5EDE5] transition-colors whitespace-nowrap shrink-0 underline underline-offset-4"
                >
                  Return to today
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {authReady && user ? (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#A99A8D] whitespace-nowrap shrink-0">
                  <Cloud className="w-3.5 h-3.5 text-[#C69367]" />
                  {isSyncing ? 'Syncing…' : user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="btn-espresso inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-xs text-[#A99A8D] whitespace-nowrap shrink-0">
                  Local preview
                </span>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="btn-bronze inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sync with Google
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Centered sculptural display header */}
        <div className="text-center py-2">
          <div className="inline-flex items-center gap-3 sm:gap-4">
            <span aria-hidden="true" className="hidden sm:block w-14 h-px bg-gradient-to-r from-transparent to-[#8B5E3C]/65" />
            <h1 className="font-display text-[2.1rem] sm:text-5xl lg:text-[3.5rem] font-semibold tracking-[0.15em] sm:tracking-[0.2em] text-[#F5EDE5] leading-none text-balance">
              HABIT TRACKER
            </h1>
            <span aria-hidden="true" className="hidden sm:block w-14 h-px bg-gradient-to-l from-transparent to-[#8B5E3C]/65" />
          </div>
          <p className="text-[11px] sm:text-[13px] tracking-[0.08em] sm:tracking-[0.14em] text-[#A99A8D] mt-2.5 sm:mt-3 text-balance max-w-md sm:max-w-none mx-auto">
            Daily focus · Hydration · Rest · Movement · Ledger
          </p>
        </div>

        {/* Clean horizontal navigation strip across Overview and the 6 dedicated pages */}
        <nav
          aria-label="Dashboard sections"
          className="mt-5 sm:mt-6 flex items-center justify-start sm:justify-center gap-1 overflow-x-auto custom-scroll pb-1"
        >
          <div className="inset-well inline-flex items-center gap-0.5 sm:gap-1 p-1 rounded-xl shrink-0">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-2.5 sm:px-4 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-all duration-150 ${
                    active
                      ? 'bg-gradient-to-b from-[#4B2E23] to-[#342018] text-[#F5EDE5] shadow-[inset_0_1px_0_rgba(245,237,229,0.16),0_4px_10px_-4px_rgba(0,0,0,0.7)] border border-[#8B5E3C]/60'
                      : 'text-[#A99A8D] hover:text-[#F5EDE5]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
}
