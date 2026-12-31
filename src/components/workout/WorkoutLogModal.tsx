import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Modal } from '../Modal';
import {
  CustomActivity,
  WORKOUT_CATEGORIES,
  WorkoutCategory,
  WorkoutItem,
  WorkoutSet,
  WorkoutTrackingType,
} from '../../types/habit';
import {
  GYM_MUSCLE_GROUPS,
  PRESET_EXERCISES,
  TRACKING_TYPE_LABELS,
  WORKOUT_CATEGORY_META,
  normalizeWorkoutCategory,
} from '../../data/workoutLibrary';
import { computeSpeedKmh, validateWorkoutEntry } from '../../utils/workoutAnalytics';

export interface WorkoutPrefill {
  name: string;
  category: WorkoutCategory;
  muscleGroup?: string;
  trackingType: WorkoutTrackingType;
  defaultDuration?: number;
  defaultCalories?: number;
}

interface WorkoutLogModalProps {
  open: boolean;
  onClose: () => void;
  defaultDateKey: string;
  editingWorkout?: WorkoutItem | null;
  prefill?: WorkoutPrefill | null;
  customActivities: CustomActivity[];
  onSave: (entry: Omit<WorkoutItem, 'id'>, editingId?: string) => Promise<void>;
}

const DEFAULT_SET: WorkoutSet = { reps: 10, weightKg: 0 };

export function WorkoutLogModal({
  open,
  onClose,
  defaultDateKey,
  editingWorkout,
  prefill,
  customActivities,
  onSave,
}: WorkoutLogModalProps) {
  const [dateKey, setDateKey] = useState(defaultDateKey);
  const [category, setCategory] = useState<WorkoutCategory>('Gym Training');
  const [muscleGroup, setMuscleGroup] = useState<string>('Chest');
  const [exerciseName, setExerciseName] = useState('');
  const [trackingType, setTrackingType] = useState<WorkoutTrackingType>('sets_reps_weight');
  const [durationMinutes, setDurationMinutes] = useState('45');
  const [caloriesBurned, setCaloriesBurned] = useState('320');
  const [completed, setCompleted] = useState(true);
  const [sets, setSets] = useState<WorkoutSet[]>([{ ...DEFAULT_SET }]);
  const [distanceKm, setDistanceKm] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormError(null);
    setSubmitting(false);

    if (editingWorkout) {
      const normalizedCat = normalizeWorkoutCategory(editingWorkout.workoutType);
      const inferredTracking =
        editingWorkout.trackingType || WORKOUT_CATEGORY_META[normalizedCat].trackingType;
      setDateKey(editingWorkout.dateKey);
      setCategory(normalizedCat);
      setMuscleGroup(editingWorkout.muscleGroup || 'Chest');
      setExerciseName(editingWorkout.exerciseName);
      setTrackingType(inferredTracking);
      setDurationMinutes(String(editingWorkout.durationMinutes));
      setCaloriesBurned(String(editingWorkout.caloriesBurned));
      setCompleted(editingWorkout.completed);
      setSets(
        editingWorkout.sets && editingWorkout.sets.length > 0
          ? editingWorkout.sets.map((s) => ({ reps: s.reps, weightKg: s.weightKg }))
          : [{ reps: editingWorkout.reps || 10, weightKg: editingWorkout.weightKg || 0 }]
      );
      setDistanceKm(editingWorkout.distanceKm ? String(editingWorkout.distanceKm) : '');
      setNotes(editingWorkout.notes || '');
      return;
    }

    if (prefill) {
      setDateKey(defaultDateKey);
      setCategory(prefill.category);
      setMuscleGroup(prefill.muscleGroup || 'Chest');
      setExerciseName(prefill.name);
      setTrackingType(prefill.trackingType);
      setDurationMinutes(String(prefill.defaultDuration ?? 40));
      setCaloriesBurned(String(prefill.defaultCalories ?? 300));
      setCompleted(true);
      setSets([
        { reps: 10, weightKg: 0 },
        { reps: 10, weightKg: 0 },
        { reps: 10, weightKg: 0 },
      ]);
      setDistanceKm('');
      setNotes('');
      return;
    }

    setDateKey(defaultDateKey);
    setCategory('Gym Training');
    setMuscleGroup('Chest');
    setExerciseName('');
    setTrackingType('sets_reps_weight');
    setDurationMinutes('45');
    setCaloriesBurned('320');
    setCompleted(true);
    setSets([
      { reps: 10, weightKg: 0 },
      { reps: 10, weightKg: 0 },
      { reps: 10, weightKg: 0 },
    ]);
    setDistanceKm('');
    setNotes('');
  }, [open, editingWorkout, prefill, defaultDateKey]);

  const suggestedActivities = useMemo(() => {
    const presets = PRESET_EXERCISES.filter((p) => {
      if (p.category !== category) return false;
      if (category === 'Gym Training' && muscleGroup) {
        return p.muscleGroup === muscleGroup;
      }
      return true;
    }).map((p) => ({
      name: p.name,
      trackingType: p.trackingType,
      muscleGroup: p.muscleGroup,
      defaultDuration: p.defaultDuration,
      defaultCalories: p.defaultCalories,
      isCustom: false,
    }));

    const customs = customActivities
      .filter((c) => {
        if (c.category !== category) return false;
        if (category === 'Gym Training' && c.muscleGroup && muscleGroup) {
          return c.muscleGroup === muscleGroup;
        }
        return true;
      })
      .map((c) => ({
        name: c.name,
        trackingType: c.trackingType,
        muscleGroup: c.muscleGroup,
        defaultDuration: 35,
        defaultCalories: 260,
        isCustom: true,
      }));

    return [...customs, ...presets];
  }, [category, muscleGroup, customActivities]);

  const handleCategoryChange = (nextCategory: WorkoutCategory) => {
    setCategory(nextCategory);
    setTrackingType(WORKOUT_CATEGORY_META[nextCategory].trackingType);
  };

  const handlePickActivity = (item: {
    name: string;
    trackingType: WorkoutTrackingType;
    defaultDuration: number;
    defaultCalories: number;
  }) => {
    setExerciseName(item.name);
    setTrackingType(item.trackingType);
    if (!editingWorkout) {
      setDurationMinutes(String(item.defaultDuration));
      setCaloriesBurned(String(item.defaultCalories));
    }
  };

  const handleSetChange = (index: number, field: keyof WorkoutSet, raw: string) => {
    setSets((prev) =>
      prev.map((row, idx) =>
        idx === index ? { ...row, [field]: raw === '' ? 0 : Number(raw) } : row
      )
    );
  };

  const addSetRow = () => {
    setSets((prev) => {
      if (prev.length >= 25) return prev;
      const last = prev[prev.length - 1] || DEFAULT_SET;
      return [...prev, { reps: last.reps, weightKg: last.weightKg }];
    });
  };

  const removeSetRow = (index: number) => {
    setSets((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
  };

  const liveSpeed = useMemo(() => {
    return computeSpeedKmh(Number(distanceKm), Number(durationMinutes));
  }, [distanceKm, durationMinutes]);

  const totalVolume = useMemo(() => {
    return Math.round(
      sets.reduce((sum, s) => sum + (Number(s.reps) || 0) * (Number(s.weightKg) || 0), 0)
    );
  }, [sets]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const res = validateWorkoutEntry({
      dateKey,
      workoutType: category,
      exerciseName,
      durationMinutes: Number(durationMinutes),
      caloriesBurned: Number(caloriesBurned || 0),
      completed,
      muscleGroup: category === 'Gym Training' ? muscleGroup : undefined,
      trackingType,
      sets: trackingType === 'sets_reps_weight' ? sets : undefined,
      distanceKm:
        trackingType === 'distance_duration' && distanceKm.trim() !== ''
          ? Number(distanceKm)
          : undefined,
      notes,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setSubmitting(true);
    try {
      await onSave(res.value, editingWorkout?.id);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingWorkout ? 'Edit workout' : 'Log workout'}
      subtitle="Choose a category, log sets, distance, duration, or performance notes."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {formError && (
          <p className="text-xs text-[#F2B1A4] bg-[#4A221A]/60 border border-[#8B4739]/60 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}

        {/* Category & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="wo-category" className="block text-xs text-[#A99A8D] mb-1.5">
              Fitness category
            </label>
            <select
              id="wo-category"
              value={category}
              onChange={(e) => handleCategoryChange(e.target.value as WorkoutCategory)}
              className="espresso-input px-3 py-2 text-xs"
            >
              {WORKOUT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-[#1A120E]">
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="wo-date" className="block text-xs text-[#A99A8D] mb-1.5">
              Date
            </label>
            <input
              id="wo-date"
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="espresso-input px-3 py-2 text-xs font-mono-num"
            />
          </div>
        </div>

        {/* Gym Muscle Group filter */}
        {category === 'Gym Training' && (
          <div>
            <span className="block text-xs text-[#A99A8D] mb-1.5">Muscle group</span>
            <div className="flex flex-wrap gap-1.5">
              {GYM_MUSCLE_GROUPS.map((group) => (
                <button
                  key={group}
                  type="button"
                  onClick={() => setMuscleGroup(group)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors border ${
                    muscleGroup === group
                      ? 'bg-[#4B2E23] text-[#F5EDE5] border-[#C69367]/60'
                      : 'bg-[#18110D] text-[#A99A8D] border-[#49352B] hover:text-[#F5EDE5]'
                  }`}
                >
                  {group}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick pick from library & custom activities */}
        {suggestedActivities.length > 0 && (
          <div>
            <span className="block text-[11px] text-[#A99A8D] mb-1.5">
              Quick pick ({category === 'Gym Training' ? muscleGroup : WORKOUT_CATEGORY_META[category].shortLabel})
            </span>
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto custom-scroll pr-1">
              {suggestedActivities.map((item) => {
                const selected = exerciseName.toLowerCase() === item.name.toLowerCase();
                return (
                  <button
                    key={`${item.isCustom ? 'c' : 'p'}-${item.name}`}
                    type="button"
                    onClick={() => handlePickActivity(item)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] transition-colors border ${
                      selected
                        ? 'bg-[#8B5E3C] text-[#FDF8F3] border-[#C69367]/70'
                        : 'bg-[#1D1410] text-[#D8C9BC] border-[#49352B] hover:border-[#8B5E3C]'
                    }`}
                  >
                    {item.name}
                    {item.isCustom ? ' *' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Activity name + tracking mode */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          <div className="sm:col-span-3">
            <label htmlFor="wo-name" className="block text-xs text-[#A99A8D] mb-1.5">
              Activity name
            </label>
            <input
              id="wo-name"
              type="text"
              value={exerciseName}
              onChange={(e) => setExerciseName(e.target.value)}
              placeholder="e.g., Bench Press, Running, Surya Namaskar"
              maxLength={80}
              className="espresso-input px-3.5 py-2 text-sm"
              autoFocus={!editingWorkout && !prefill}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="wo-tracking" className="block text-xs text-[#A99A8D] mb-1.5">
              Tracking mode
            </label>
            <select
              id="wo-tracking"
              value={trackingType}
              onChange={(e) => setTrackingType(e.target.value as WorkoutTrackingType)}
              className="espresso-input px-2.5 py-2 text-[11px]"
            >
              {(Object.keys(TRACKING_TYPE_LABELS) as WorkoutTrackingType[]).map((key) => (
                <option key={key} value={key} className="bg-[#1A120E]">
                  {TRACKING_TYPE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Duration & Calories */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="wo-duration" className="block text-xs text-[#A99A8D] mb-1.5">
              Duration (min)
            </label>
            <input
              id="wo-duration"
              type="number"
              min={1}
              max={480}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="espresso-input px-3 py-2 text-sm font-mono-num"
            />
          </div>
          <div>
            <label htmlFor="wo-cal" className="block text-xs text-[#A99A8D] mb-1.5">
              Calories burned {trackingType === 'sports' ? '(optional)' : ''}
            </label>
            <input
              id="wo-cal"
              type="number"
              min={0}
              max={5000}
              value={caloriesBurned}
              onChange={(e) => setCaloriesBurned(e.target.value)}
              className="espresso-input px-3 py-2 text-sm font-mono-num"
            />
          </div>
        </div>

        {/* Dynamic Sets, Reps & Weight (kg) */}
        {trackingType === 'sets_reps_weight' && (
          <div className="inset-well p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-[#F5EDE5]">Individual sets</span>
                {totalVolume > 0 && (
                  <span className="ml-2 text-[11px] text-[#C69367] font-mono-num tabular-nums">
                    {totalVolume.toLocaleString()} kg volume
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={addSetRow}
                className="btn-espresso px-2.5 py-1 rounded-lg text-[11px] inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                Add set
              </button>
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto custom-scroll pr-1">
              {sets.map((setRow, idx) => (
                <div key={idx} className="grid grid-cols-[44px_1fr_1fr_32px] items-center gap-2">
                  <span className="font-mono-num text-[11px] text-[#A99A8D]">Set {idx + 1}</span>
                  <div>
                    <label className="sr-only" htmlFor={`wo-set-reps-${idx}`}>
                      Set {idx + 1} reps
                    </label>
                    <div className="relative">
                      <input
                        id={`wo-set-reps-${idx}`}
                        type="number"
                        min={1}
                        max={500}
                        value={setRow.reps}
                        onChange={(e) => handleSetChange(idx, 'reps', e.target.value)}
                        className="espresso-input px-2.5 py-1.5 text-xs font-mono-num pr-9"
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-[#A99A8D]">
                        reps
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="sr-only" htmlFor={`wo-set-kg-${idx}`}>
                      Set {idx + 1} weight in kg
                    </label>
                    <div className="relative">
                      <input
                        id={`wo-set-kg-${idx}`}
                        type="number"
                        min={0}
                        max={1000}
                        step="0.5"
                        value={setRow.weightKg}
                        onChange={(e) => handleSetChange(idx, 'weightKg', e.target.value)}
                        className="espresso-input px-2.5 py-1.5 text-xs font-mono-num pr-7"
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-[#A99A8D]">
                        kg
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeSetRow(idx)}
                    disabled={sets.length <= 1}
                    aria-label={`Remove set ${idx + 1}`}
                    className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-30 hover:text-[#E28A78]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Dynamic Distance & Auto-computed Speed */}
        {trackingType === 'distance_duration' && (
          <div className="inset-well p-3.5 grid grid-cols-2 gap-3 items-end">
            <div>
              <label htmlFor="wo-distance" className="block text-xs text-[#A99A8D] mb-1.5">
                Distance (km)
              </label>
              <input
                id="wo-distance"
                type="number"
                min={0}
                max={500}
                step="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                placeholder="e.g., 5.0"
                className="espresso-input px-3 py-2 text-sm font-mono-num"
              />
            </div>
            <div className="pb-1.5">
              <span className="block text-[11px] text-[#A99A8D] mb-0.5">Average speed</span>
              <span className="font-mono-num text-base font-medium text-[#C69367] tabular-nums">
                {liveSpeed > 0 ? `${liveSpeed} km/h` : '—'}
              </span>
            </div>
          </div>
        )}

        {/* Notes */}
        <div>
          <label htmlFor="wo-notes" className="block text-xs text-[#A99A8D] mb-1.5">
            {trackingType === 'sports' ? 'Performance notes' : 'Session notes (optional)'}
          </label>
          <textarea
            id="wo-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={300}
            rows={2}
            placeholder={
              trackingType === 'sports'
                ? 'Score, highlights, stamina, or areas to improve...'
                : 'Tempo, form cues, or how the session felt...'
            }
            className="espresso-input px-3.5 py-2 text-xs resize-none"
          />
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#F5EDE5] cursor-pointer">
          <input
            type="checkbox"
            checked={completed}
            onChange={(e) => setCompleted(e.target.checked)}
            className="accent-[#8B5E3C] w-4 h-4 rounded"
          />
          Completed session
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-espresso px-4 py-2 rounded-xl text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-bronze px-5 py-2 rounded-xl text-xs font-medium disabled:opacity-60"
          >
            {editingWorkout ? 'Save changes' : 'Save workout'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
