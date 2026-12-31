import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, Dumbbell, Maximize2, Pencil, Plus, Trash2 } from 'lucide-react';
import { BentoPanel } from '../BentoPanel';
import { useHabitStore } from '../../context/HabitContext';
import { WORKOUT_CATEGORIES, WorkoutCategory, WorkoutItem } from '../../types/habit';
import { WORKOUT_CATEGORY_META, normalizeWorkoutCategory } from '../../data/workoutLibrary';
import { computeWorkoutAnalytics } from '../../utils/workoutAnalytics';
import { formatShortDate, getLastNDaysKeys, getMonthKey } from '../../utils/dateUtils';
import { WorkoutLogModal, WorkoutPrefill } from '../workout/WorkoutLogModal';
import { WorkoutLibraryView } from '../workout/WorkoutLibraryView';
import { CustomActivitiesView } from '../workout/CustomActivitiesView';
import { WorkoutAnalyticsView } from '../workout/WorkoutAnalyticsView';

interface WorkoutTrackerPanelProps {
  expanded?: boolean;
  onExpand?: () => void;
  className?: string;
}

type ExpandedTab = 'history' | 'library' | 'custom' | 'analytics';
type HistoryRange = 'today' | 'week' | 'month' | 'all';

function formatWorkoutMeta(wo: WorkoutItem): string {
  const cat = normalizeWorkoutCategory(wo.workoutType);
  const shortCat = WORKOUT_CATEGORY_META[cat].shortLabel;
  const parts: string[] = [shortCat];

  if (wo.sets && wo.sets.length > 0) {
    const peakWeight = Math.max(...wo.sets.map((s) => s.weightKg));
    parts.push(
      peakWeight > 0 ? `${wo.sets.length}×${peakWeight}kg` : `${wo.sets.length} sets`
    );
  } else if (wo.distanceKm && wo.distanceKm > 0) {
    parts.push(`${wo.distanceKm} km`);
  }

  parts.push(`${wo.durationMinutes}m`);
  return parts.join(' · ');
}

export function WorkoutTrackerPanel({
  expanded = false,
  onExpand,
  className = '',
}: WorkoutTrackerPanelProps) {
  const {
    data,
    selectedDateKey,
    addWorkout,
    updateWorkout,
    toggleWorkout,
    deleteWorkout,
    addCustomActivity,
    updateCustomActivity,
    deleteCustomActivity,
  } = useHabitStore();

  const [metric, setMetric] = useState<'minutes' | 'calories'>('minutes');
  const [activeTab, setActiveTab] = useState<ExpandedTab>('history');
  const [rangeFilter, setRangeFilter] = useState<HistoryRange>('all');
  const [categoryFilter, setCategoryFilter] = useState<WorkoutCategory | 'all'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<WorkoutItem | null>(null);
  const [prefill, setPrefill] = useState<WorkoutPrefill | null>(null);

  const analytics = useMemo(
    () => computeWorkoutAnalytics(data.workouts, selectedDateKey),
    [data.workouts, selectedDateKey]
  );

  const compactWorkouts = useMemo(
    () =>
      [...data.workouts]
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
        .slice(0, 3),
    [data.workouts]
  );

  const filteredWorkouts = useMemo(() => {
    const weekSet = new Set(getLastNDaysKeys(selectedDateKey, 7));
    const currentMonth = getMonthKey(selectedDateKey);
    return [...data.workouts]
      .filter((wo) => {
        if (rangeFilter === 'today' && wo.dateKey !== selectedDateKey) return false;
        if (rangeFilter === 'week' && !weekSet.has(wo.dateKey)) return false;
        if (rangeFilter === 'month' && getMonthKey(wo.dateKey) !== currentMonth) return false;
        if (categoryFilter !== 'all' && normalizeWorkoutCategory(wo.workoutType) !== categoryFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [data.workouts, rangeFilter, categoryFilter, selectedDateKey]);

  const openAdd = (initialPrefill?: WorkoutPrefill) => {
    setEditingWorkout(null);
    setPrefill(initialPrefill || null);
    setModalOpen(true);
  };

  const openEdit = (wo: WorkoutItem) => {
    setPrefill(null);
    setEditingWorkout(wo);
    setModalOpen(true);
  };

  const handleSaveWorkout = async (entry: Omit<WorkoutItem, 'id'>, editingId?: string) => {
    if (editingId) {
      await updateWorkout({ ...entry, id: editingId });
    } else {
      await addWorkout(entry);
    }
  };

  // Compact Bento overview card — preserves exact original size and proportions
  if (!expanded) {
    return (
      <BentoPanel
        id="section-workout-tracker"
        ariaLabel="Workout Tracker"
        className={`p-5 sm:p-6 ${className}`}
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-wide text-[#F5EDE5] leading-tight">
              Workouts
            </h2>
            <p className="text-xs text-[#A99A8D] mt-1 tabular-nums">
              {analytics.weeklyCompleted.length} sessions ·{' '}
              {analytics.weeklyCalories.toLocaleString()} kcal
              {analytics.streak > 0 ? ` · ${analytics.streak}d streak` : ''}
            </p>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onExpand && (
              <button
                type="button"
                onClick={onExpand}
                aria-label="Open full Workouts view"
                className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => openAdd()}
              aria-label="Log workout"
              className="btn-bronze w-8 h-8 rounded-lg flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Metric toggle */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="inset-well inline-flex p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setMetric('minutes')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                metric === 'minutes' ? 'bg-[#3C281E] text-[#F5EDE5]' : 'text-[#A99A8D] hover:text-[#F5EDE5]'
              }`}
            >
              Minutes
            </button>
            <button
              type="button"
              onClick={() => setMetric('calories')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                metric === 'calories' ? 'bg-[#3C281E] text-[#F5EDE5]' : 'text-[#A99A8D] hover:text-[#F5EDE5]'
              }`}
            >
              Calories
            </button>
          </div>
          <span className="font-mono-num text-xs text-[#C69367] tabular-nums">
            {metric === 'minutes'
              ? `${analytics.weeklyMinutes} min`
              : `${analytics.weeklyCalories.toLocaleString()} kcal`}
          </span>
        </div>

        {/* Weekly Bar Chart */}
        <div className="inset-well p-2.5 mb-3 h-[126px]">
          {data.workouts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-3">
              <div className="w-8 h-8 rounded-lg bg-[#1E1510] border border-[#49352B] flex items-center justify-center mb-2 text-[#C69367]">
                <Dumbbell className="w-4 h-4" />
              </div>
              <p className="text-xs font-medium text-[#F5EDE5]">No workout recorded</p>
              <p className="text-[11px] text-[#A99A8D] mt-0.5">Log your first workout.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.weeklySeries} margin={{ top: 6, right: 4, left: -28, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(169,154,141,0.1)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#A99A8D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#A99A8D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(139,94,60,0.12)' }}
                  contentStyle={{
                    backgroundColor: '#1E1510',
                    borderColor: '#6E4B38',
                    borderRadius: 10,
                    color: '#F5EDE5',
                    fontSize: 12,
                  }}
                  formatter={(value: unknown) => [
                    metric === 'minutes' ? `${value} min` : `${value} kcal`,
                    metric === 'minutes' ? 'Duration' : 'Burned',
                  ]}
                />
                <Bar
                  dataKey={metric}
                  fill="#C69367"
                  radius={[6, 6, 2, 2]}
                  maxBarSize={26}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Compact recent workouts list */}
        <div className="space-y-2 overflow-y-auto custom-scroll flex-1">
          {compactWorkouts.length === 0 ? (
            <div className="text-center py-2">
              <button
                type="button"
                onClick={() => openAdd()}
                className="btn-espresso px-3.5 py-1.5 rounded-lg text-[11px] font-medium"
              >
                Log workout
              </button>
            </div>
          ) : (
            compactWorkouts.map((wo) => (
              <div
                key={wo.id}
                className="task-plank rounded-xl px-3 py-2 flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() => void toggleWorkout(wo.id)}
                  aria-label={
                    wo.completed
                      ? `Mark workout "${wo.exerciseName}" pending`
                      : `Mark workout "${wo.exerciseName}" completed`
                  }
                  aria-pressed={wo.completed}
                  className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                    wo.completed
                      ? 'bg-[#8B5E3C] text-[#FDF8F3] border border-[#C69367]/60'
                      : 'bg-[#140E0B] border border-[#5C4234]'
                  }`}
                >
                  {wo.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#F5EDE5] truncate">{wo.exerciseName}</p>
                  <p className="text-[11px] text-[#A99A8D] truncate tabular-nums">
                    {formatWorkoutMeta(wo)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openEdit(wo)}
                  aria-label={`Edit workout "${wo.exerciseName}"`}
                  className="btn-subtle w-6 h-6 rounded-md flex items-center justify-center shrink-0"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => void deleteWorkout(wo.id)}
                  aria-label={`Delete workout "${wo.exerciseName}"`}
                  className="btn-subtle w-6 h-6 rounded-md flex items-center justify-center shrink-0 hover:text-[#E28A78]"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))
          )}
        </div>

        <WorkoutLogModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          defaultDateKey={selectedDateKey}
          editingWorkout={editingWorkout}
          prefill={prefill}
          customActivities={data.customActivities || []}
          onSave={handleSaveWorkout}
        />
      </BentoPanel>
    );
  }

  // Expanded full Fitness & Physical Activity Tracker view
  return (
    <BentoPanel
      id="section-workout-tracker"
      ariaLabel="Fitness & Physical Activity Tracker"
      tiltStrength={0}
      className={`p-5 sm:p-7 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-5">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-wide text-[#F5EDE5] leading-tight">
            Fitness & Physical Activity
          </h2>
          <p className="text-xs text-[#A99A8D] mt-1 tabular-nums">
            {analytics.weeklyCompleted.length} sessions this week · {analytics.weeklyMinutes} min ·{' '}
            {analytics.weeklyCalories.toLocaleString()} kcal ·{' '}
            <span className="text-[#C69367]">
              {analytics.streak} {analytics.streak === 1 ? 'day' : 'days'} streak
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => openAdd()}
          className="btn-bronze px-4 py-2.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 self-start"
        >
          <Plus className="w-4 h-4" />
          Log activity
        </button>
      </div>

      {/* Section navigation tabs */}
      <div className="inset-well p-1 grid grid-cols-2 sm:inline-flex gap-1 mb-5 w-full sm:w-auto self-start">
        {(
          [
            { id: 'history', label: 'Log & History' },
            { id: 'library', label: 'Exercise Library' },
            { id: 'custom', label: 'Custom Activities' },
            { id: 'analytics', label: 'Analytics & PRs' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors text-center ${
              activeTab === tab.id
                ? 'bg-[#4B2E23] text-[#F5EDE5] border border-[#C69367]/40'
                : 'text-[#A99A8D] hover:text-[#F5EDE5] border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active tab body */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {/* Today quick summary strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="inset-well px-4 py-3">
              <span className="text-[11px] text-[#A99A8D] block">Today</span>
              <span className="font-mono-num text-lg font-semibold text-[#F5EDE5] tabular-nums">
                {analytics.todayActivities.length}{' '}
                <span className="text-xs font-normal text-[#A99A8D]">
                  {analytics.todayActivities.length === 1 ? 'activity' : 'activities'}
                </span>
              </span>
            </div>
            <div className="inset-well px-4 py-3">
              <span className="text-[11px] text-[#A99A8D] block">Weekly duration</span>
              <span className="font-mono-num text-lg font-semibold text-[#F5EDE5] tabular-nums">
                {analytics.weeklyMinutes}{' '}
                <span className="text-xs font-normal text-[#A99A8D]">min</span>
              </span>
            </div>
            <div className="inset-well px-4 py-3">
              <span className="text-[11px] text-[#A99A8D] block">Weekly distance</span>
              <span className="font-mono-num text-lg font-semibold text-[#F5EDE5] tabular-nums">
                {analytics.weeklyDistanceKm}{' '}
                <span className="text-xs font-normal text-[#A99A8D]">km</span>
              </span>
            </div>
            <div className="inset-well px-4 py-3">
              <span className="text-[11px] text-[#A99A8D] block">Monthly sessions</span>
              <span className="font-mono-num text-lg font-semibold text-[#C69367] tabular-nums">
                {analytics.monthlyCompleted.length}
              </span>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="inset-well inline-flex p-0.5 rounded-lg self-start">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: 'week', label: 'Week' },
                  { id: 'month', label: 'Month' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRangeFilter(r.id)}
                  className={`px-3 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    rangeFilter === r.id ? 'bg-[#3C281E] text-[#F5EDE5]' : 'text-[#A99A8D] hover:text-[#F5EDE5]'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <div className="w-full sm:w-56">
              <label htmlFor="wo-filter-cat" className="sr-only">
                Filter by category
              </label>
              <select
                id="wo-filter-cat"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as WorkoutCategory | 'all')}
                className="espresso-input px-3 py-1.5 text-xs"
              >
                <option value="all" className="bg-[#1A120E]">
                  All 12 categories
                </option>
                {WORKOUT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#1A120E]">
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Rich workout history list */}
          {filteredWorkouts.length === 0 ? (
            <div className="inset-well p-8 text-center flex flex-col items-center">
              <div className="w-10 h-10 rounded-xl bg-[#1E1510] border border-[#49352B] flex items-center justify-center mb-3 text-[#C69367]">
                <Dumbbell className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[#F5EDE5]">
                {data.workouts.length === 0 ? 'No workout recorded' : 'No workouts match this filter'}
              </p>
              <p className="text-xs text-[#A99A8D] mt-1 mb-4">
                {data.workouts.length === 0
                  ? 'Log your first workout.'
                  : 'Try another date range or category.'}
              </p>
              {data.workouts.length === 0 && (
                <button
                  type="button"
                  onClick={() => openAdd()}
                  className="btn-espresso px-4 py-2 rounded-lg text-xs font-medium"
                >
                  Log workout
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredWorkouts.map((wo) => {
                const cat = normalizeWorkoutCategory(wo.workoutType);
                return (
                  <div
                    key={wo.id}
                    className="task-plank rounded-xl px-4 py-3 flex items-start gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => void toggleWorkout(wo.id)}
                      aria-label={
                        wo.completed
                          ? `Mark workout "${wo.exerciseName}" pending`
                          : `Mark workout "${wo.exerciseName}" completed`
                      }
                      aria-pressed={wo.completed}
                      className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                        wo.completed
                          ? 'bg-[#8B5E3C] text-[#FDF8F3] border border-[#C69367]/60'
                          : 'bg-[#140E0B] border border-[#5C4234]'
                      }`}
                    >
                      {wo.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                    </button>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-[#F5EDE5] leading-snug">
                          {wo.exerciseName}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-mono-num text-[11px] text-[#A99A8D] mr-1">
                            {formatShortDate(wo.dateKey)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEdit(wo)}
                            aria-label={`Edit workout "${wo.exerciseName}"`}
                            className="btn-subtle w-7 h-7 rounded-lg flex items-center justify-center"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteWorkout(wo.id)}
                            aria-label={`Delete workout "${wo.exerciseName}"`}
                            className="btn-subtle w-7 h-7 rounded-lg flex items-center justify-center hover:text-[#E28A78]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs text-[#C69367] tabular-nums">
                        {cat}
                        {wo.muscleGroup ? ` · ${wo.muscleGroup}` : ''} · {wo.durationMinutes} min
                        {wo.caloriesBurned > 0 ? ` · ${wo.caloriesBurned} kcal` : ''}
                        {wo.distanceKm && wo.distanceKm > 0 ? ` · ${wo.distanceKm} km` : ''}
                        {wo.speedKmh && wo.speedKmh > 0 ? ` (${wo.speedKmh} km/h)` : ''}
                      </p>

                      {wo.sets && wo.sets.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {wo.sets.map((s, idx) => (
                            <span
                              key={idx}
                              className="font-mono-num text-[10px] sm:text-[11px] text-[#D8C9BC] bg-[#16100C] border border-[#3E2C22] rounded-md px-2 py-0.5 tabular-nums whitespace-nowrap"
                            >
                              S{idx + 1}: {s.reps}r{s.weightKg > 0 ? ` @ ${s.weightKg}kg` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      {wo.notes && (
                        <p className="text-xs text-[#A99A8D] leading-relaxed pt-0.5">{wo.notes}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'library' && (
        <WorkoutLibraryView
          customActivities={data.customActivities || []}
          onSelectExercise={(item) => openAdd(item)}
        />
      )}

      {activeTab === 'custom' && (
        <CustomActivitiesView
          activities={data.customActivities || []}
          onAdd={addCustomActivity}
          onUpdate={updateCustomActivity}
          onDelete={deleteCustomActivity}
          onLogActivity={(item) => openAdd(item)}
        />
      )}

      {activeTab === 'analytics' && (
        <WorkoutAnalyticsView workouts={data.workouts} referenceDateKey={selectedDateKey} />
      )}

      <WorkoutLogModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        defaultDateKey={selectedDateKey}
        editingWorkout={editingWorkout}
        prefill={prefill}
        customActivities={data.customActivities || []}
        onSave={handleSaveWorkout}
      />
    </BentoPanel>
  );
}
