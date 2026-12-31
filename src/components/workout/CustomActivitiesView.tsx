import React, { useState } from 'react';
import { Pencil, Play, Plus, Trash2 } from 'lucide-react';
import {
  CustomActivity,
  WORKOUT_CATEGORIES,
  WorkoutCategory,
  WorkoutTrackingType,
} from '../../types/habit';
import {
  GYM_MUSCLE_GROUPS,
  TRACKING_TYPE_LABELS,
  WORKOUT_CATEGORY_META,
} from '../../data/workoutLibrary';
import { validateCustomActivityInput } from '../../utils/workoutAnalytics';
import { WorkoutPrefill } from './WorkoutLogModal';

interface CustomActivitiesViewProps {
  activities: CustomActivity[];
  onAdd: (input: Omit<CustomActivity, 'id'>) => Promise<void>;
  onUpdate: (activity: CustomActivity) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onLogActivity: (prefill: WorkoutPrefill) => void;
}

export function CustomActivitiesView({
  activities,
  onAdd,
  onUpdate,
  onDelete,
  onLogActivity,
}: CustomActivitiesViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('Gym Training');
  const [trackingType, setTrackingType] = useState<WorkoutTrackingType>('sets_reps_weight');
  const [muscleGroup, setMuscleGroup] = useState<string>('Legs');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('Gym Training');
    setTrackingType('sets_reps_weight');
    setMuscleGroup('Legs');
    setError(null);
  };

  const startEdit = (activity: CustomActivity) => {
    setEditingId(activity.id);
    setName(activity.name);
    setCategory(activity.category);
    setTrackingType(activity.trackingType);
    setMuscleGroup(activity.muscleGroup || 'Chest');
    setError(null);
  };

  const handleCategoryChange = (next: WorkoutCategory) => {
    setCategory(next);
    if (!editingId) {
      setTrackingType(WORKOUT_CATEGORY_META[next].trackingType);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = validateCustomActivityInput({
      name,
      category,
      trackingType,
      muscleGroup: category === 'Gym Training' ? muscleGroup : undefined,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await onUpdate({ id: editingId, ...res.value });
      } else {
        await onAdd(res.value);
      }
      resetForm();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
      {/* Add / Edit form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="inset-well p-4 sm:p-5 space-y-3.5 lg:col-span-2 self-start"
      >
        <div>
          <h3 className="font-display text-xl font-semibold text-[#F5EDE5]">
            {editingId ? 'Edit custom activity' : 'Create custom activity'}
          </h3>
          <p className="text-xs text-[#A99A8D] mt-0.5">
            Save exercises or drills tailored to your own routine.
          </p>
        </div>

        {error && (
          <p className="text-xs text-[#F2B1A4] bg-[#4A221A]/60 border border-[#8B4739]/60 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="ca-name" className="block text-xs text-[#A99A8D] mb-1.5">
            Activity name
          </label>
          <input
            id="ca-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Bulgarian Split Squats"
            maxLength={80}
            className="espresso-input px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="ca-category" className="block text-xs text-[#A99A8D] mb-1.5">
            Category
          </label>
          <select
            id="ca-category"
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

        {category === 'Gym Training' && (
          <div>
            <label htmlFor="ca-muscle" className="block text-xs text-[#A99A8D] mb-1.5">
              Muscle group
            </label>
            <select
              id="ca-muscle"
              value={muscleGroup}
              onChange={(e) => setMuscleGroup(e.target.value)}
              className="espresso-input px-3 py-2 text-xs"
            >
              {GYM_MUSCLE_GROUPS.map((g) => (
                <option key={g} value={g} className="bg-[#1A120E]">
                  {g}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label htmlFor="ca-tracking" className="block text-xs text-[#A99A8D] mb-1.5">
            Tracking type
          </label>
          <select
            id="ca-tracking"
            value={trackingType}
            onChange={(e) => setTrackingType(e.target.value as WorkoutTrackingType)}
            className="espresso-input px-3 py-2 text-xs"
          >
            {(Object.keys(TRACKING_TYPE_LABELS) as WorkoutTrackingType[]).map((key) => (
              <option key={key} value={key} className="bg-[#1A120E]">
                {TRACKING_TYPE_LABELS[key]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="btn-bronze px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Plus className="w-3.5 h-3.5" />
            {editingId ? 'Save changes' : 'Add activity'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="btn-espresso px-3.5 py-2 rounded-xl text-xs font-medium"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Saved custom activities list */}
      <div className="lg:col-span-3 space-y-2.5">
        <div className="flex items-baseline justify-between px-1">
          <h3 className="font-display text-xl font-semibold text-[#F5EDE5]">Saved custom activities</h3>
          <span className="font-mono-num text-xs text-[#A99A8D]">{activities.length} total</span>
        </div>

        {activities.length === 0 ? (
          <div className="inset-well p-6 text-center">
            <p className="text-xs text-[#A99A8D]">
              No custom activities yet. Create your first exercise or drill on the left.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {activities.map((item) => (
              <div
                key={item.id}
                className="task-plank rounded-xl px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-[#F5EDE5] truncate">{item.name}</p>
                  <p className="text-[11px] text-[#A99A8D] mt-0.5 truncate">
                    {item.category}
                    {item.muscleGroup ? ` · ${item.muscleGroup}` : ''} ·{' '}
                    {TRACKING_TYPE_LABELS[item.trackingType]}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onLogActivity({
                        name: item.name,
                        category: item.category,
                        muscleGroup: item.muscleGroup,
                        trackingType: item.trackingType,
                      })
                    }
                    aria-label={`Log custom activity "${item.name}"`}
                    className="btn-espresso px-2.5 h-8 rounded-lg text-[11px] font-medium inline-flex items-center gap-1"
                  >
                    <Play className="w-3 h-3" />
                    Log
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={`Edit custom activity "${item.name}"`}
                    className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDelete(item.id)}
                    aria-label={`Delete custom activity "${item.name}"`}
                    className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center hover:text-[#E28A78]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
