import React, { useState } from 'react';
import { X, RotateCcw } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HabitProvider, useHabitStore } from './context/HabitContext';
import { Header } from './components/Header';
import { DailyTasksPanel } from './components/panels/DailyTasksPanel';
import { WaterIntakePanel } from './components/panels/WaterIntakePanel';
import { CalendarStreakPanel } from './components/panels/CalendarStreakPanel';
import { SleepCyclePanel } from './components/panels/SleepCyclePanel';
import { WorkoutTrackerPanel } from './components/panels/WorkoutTrackerPanel';
import { FinanceTrackerPanel } from './components/panels/FinanceTrackerPanel';
import { AppView } from './types/habit';

function DashboardShell() {
  const [activeView, setActiveView] = useState<AppView>('overview');
  const { syncError, dismissError, user, clearLocalData } = useHabitStore();

  return (
    <div className="min-h-screen flex flex-col">
      <Header activeView={activeView} onChangeView={setActiveView} />

      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 pb-10">
        <div className="max-w-[1440px] mx-auto">
          {syncError && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-[#442019]/85 border border-[#964938]/70 px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#F8CEC5]"
            >
              <span className="break-words">{syncError}</span>
              <button
                type="button"
                onClick={dismissError}
                aria-label="Dismiss alert"
                className="text-[#F8CEC5] hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeView === 'overview' ? (
            /* Asymmetrical 6-section Bento Grid
               Upper band: 4 (Daily Tasks) : 3 (Water Intake) : 5 (Calendar & Streak)
               Lower band: 5 (Sleep Cycle) : 3 (Workouts)     : 4 (Finance Ledger) */
            <div className="grid grid-cols-1 md:grid-cols-6 xl:grid-cols-12 gap-5 items-stretch">
              {/* SECTION 1 – DAILY TASKS (Large left-side panel) */}
              <DailyTasksPanel
                onExpand={() => setActiveView('tasks')}
                className="md:col-span-6 xl:col-span-4 xl:min-h-[470px]"
              />

              {/* SECTION 2 – WATER INTAKE (Upper middle compact 3D vessel panel) */}
              <WaterIntakePanel
                onExpand={() => setActiveView('hydration')}
                className="md:col-span-3 xl:col-span-3 xl:min-h-[470px]"
              />

              {/* SECTION 3 – CALENDAR WITH STREAK (Upper right large panel) */}
              <CalendarStreakPanel
                onExpand={() => setActiveView('calendar')}
                className="md:col-span-3 xl:col-span-5 xl:min-h-[470px]"
              />

              {/* SECTION 4 – SLEEP CYCLE GRAPH (Bottom left wide panel) */}
              <SleepCyclePanel
                onExpand={() => setActiveView('sleep')}
                className="md:col-span-6 xl:col-span-5 xl:min-h-[365px]"
              />

              {/* SECTION 5 – WORKOUT TRACKER (Bottom middle focused panel) */}
              <WorkoutTrackerPanel
                onExpand={() => setActiveView('workouts')}
                className="md:col-span-3 xl:col-span-3 xl:min-h-[365px]"
              />

              {/* SECTION 6 – FINANCE TRACKER (Bottom right rich ledger panel) */}
              <FinanceTrackerPanel
                onExpand={() => setActiveView('finance')}
                className="md:col-span-3 xl:col-span-4 xl:min-h-[365px]"
              />
            </div>
          ) : (
            <div className="max-w-5xl mx-auto">
              {activeView === 'tasks' && <DailyTasksPanel expanded className="min-h-[580px]" />}
              {activeView === 'hydration' && <WaterIntakePanel expanded className="min-h-[560px]" />}
              {activeView === 'calendar' && <CalendarStreakPanel expanded className="min-h-[560px]" />}
              {activeView === 'sleep' && <SleepCyclePanel expanded className="min-h-[580px]" />}
              {activeView === 'workouts' && <WorkoutTrackerPanel expanded className="min-h-[580px]" />}
              {activeView === 'finance' && <FinanceTrackerPanel expanded className="min-h-[580px]" />}
            </div>
          )}
        </div>
      </main>

      <footer className="w-full px-4 sm:px-6 lg:px-8 py-5 border-t border-[#302119]/70">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[#A99A8D]">
          <span>Habit Tracker · Personal Life Management</span>
          <div className="flex items-center gap-4">
            {!user && (
              <button
                type="button"
                onClick={clearLocalData}
                className="inline-flex items-center gap-1.5 hover:text-[#F5EDE5] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Clear local data
              </button>
            )}
            <span>{user ? 'Synced to Cloud Firestore' : 'Stored locally in browser'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HabitProvider>
        <DashboardShell />
      </HabitProvider>
    </ErrorBoundary>
  );
}
