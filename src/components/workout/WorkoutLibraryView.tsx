import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { CustomActivity, WORKOUT_CATEGORIES, WorkoutCategory } from '../../types/habit';
import {
  GYM_EXERCISES_BY_GROUP,
  GYM_MUSCLE_GROUPS,
  PRESET_EXERCISES,
  TRACKING_TYPE_LABELS,
  WORKOUT_CATEGORY_META,
} from '../../data/workoutLibrary';
import { WorkoutPrefill } from './WorkoutLogModal';

interface WorkoutLibraryViewProps {
  customActivities: CustomActivity[];
  onSelectExercise: (prefill: WorkoutPrefill) => void;
}

export function WorkoutLibraryView({
  customActivities,
  onSelectExercise,
}: WorkoutLibraryViewProps) {
  const [activeCategory, setActiveCategory] = useState<WorkoutCategory>('Gym Training');

  const meta = WORKOUT_CATEGORY_META[activeCategory];

  const categoryCustoms = useMemo(
    () => customActivities.filter((c) => c.category === activeCategory),
    [customActivities, activeCategory]
  );

  const nonGymPresets = useMemo(
    () => PRESET_EXERCISES.filter((p) => p.category === activeCategory),
    [activeCategory]
  );

  return (
    <div className="space-y-4">
      {/* Category selector across all 12 categories */}
      <div className="inset-well p-2.5">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1.5">
          {WORKOUT_CATEGORIES.map((cat) => {
            const active = cat === activeCategory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-2 rounded-lg text-[11px] font-medium text-left transition-colors border truncate ${
                  active
                    ? 'bg-[#4B2E23] text-[#F5EDE5] border-[#C69367]/60'
                    : 'bg-[#17110D] text-[#A99A8D] border-[#3A2920] hover:text-[#F5EDE5] hover:border-[#6B4A38]'
                }`}
                title={cat}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category header description */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-1">
        <div>
          <h3 className="font-display text-xl font-semibold text-[#F5EDE5]">{activeCategory}</h3>
          <p className="text-xs text-[#A99A8D] mt-0.5">{meta.description}</p>
        </div>
        <button
          type="button"
          onClick={() =>
            onSelectExercise({
              name: '',
              category: activeCategory,
              trackingType: meta.trackingType,
            })
          }
          className="btn-bronze px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          Log {meta.shortLabel}
        </button>
      </div>

      {/* Gym Training grouped by all 7 muscle groups */}
      {activeCategory === 'Gym Training' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {GYM_MUSCLE_GROUPS.map((group) => {
            const exercises = GYM_EXERCISES_BY_GROUP[group] || [];
            const customInGroup = categoryCustoms.filter((c) => c.muscleGroup === group);
            const isAbs = group === 'Abs';
            return (
              <div
                key={group}
                className={`inset-well p-4 space-y-2.5 ${
                  isAbs ? 'md:col-span-2 xl:col-span-3' : ''
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-display text-lg font-semibold text-[#F5EDE5]">{group}</h4>
                  <span className="font-mono-num text-[11px] text-[#A99A8D]">
                    {exercises.length + customInGroup.length} movements
                  </span>
                </div>
                <div
                  className={
                    isAbs
                      ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-1.5'
                      : 'space-y-1.5'
                  }
                >
                  {exercises.map((name) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() =>
                        onSelectExercise({
                          name,
                          category: 'Gym Training',
                          muscleGroup: group,
                          trackingType: 'sets_reps_weight',
                          defaultDuration: 45,
                          defaultCalories: 320,
                        })
                      }
                      className="task-plank w-full rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left hover:border-[#8B5E3C] transition-colors"
                    >
                      <span className="text-xs font-medium text-[#F5EDE5] truncate">{name}</span>
                      <Plus className="w-3.5 h-3.5 text-[#C69367] shrink-0" />
                    </button>
                  ))}
                  {customInGroup.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        onSelectExercise({
                          name: c.name,
                          category: c.category,
                          muscleGroup: c.muscleGroup,
                          trackingType: c.trackingType,
                        })
                      }
                      className="task-plank w-full rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-left hover:border-[#8B5E3C] transition-colors"
                    >
                      <span className="min-w-0 truncate">
                        <span className="text-xs font-medium text-[#F5EDE5]">{c.name}</span>
                        <span className="ml-1.5 text-[10px] text-[#C69367]">Custom</span>
                      </span>
                      <Plus className="w-3.5 h-3.5 text-[#C69367] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {nonGymPresets.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() =>
                onSelectExercise({
                  name: item.name,
                  category: item.category,
                  trackingType: item.trackingType,
                  defaultDuration: item.defaultDuration,
                  defaultCalories: item.defaultCalories,
                })
              }
              className="task-plank rounded-xl px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:border-[#8B5E3C] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F5EDE5] truncate">{item.name}</p>
                <p className="text-[11px] text-[#A99A8D] truncate mt-0.5 tabular-nums">
                  {TRACKING_TYPE_LABELS[item.trackingType]} · ~{item.defaultDuration}m
                </p>
              </div>
              <Plus className="w-4 h-4 text-[#C69367] shrink-0" />
            </button>
          ))}
          {categoryCustoms.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() =>
                onSelectExercise({
                  name: c.name,
                  category: c.category,
                  muscleGroup: c.muscleGroup,
                  trackingType: c.trackingType,
                })
              }
              className="task-plank rounded-xl px-3.5 py-3 flex items-center justify-between gap-3 text-left hover:border-[#8B5E3C] transition-colors"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F5EDE5] truncate">
                  {c.name}
                  <span className="ml-1.5 text-[10px] text-[#C69367]">Custom</span>
                </p>
                <p className="text-[11px] text-[#A99A8D] truncate mt-0.5">
                  {TRACKING_TYPE_LABELS[c.trackingType]}
                </p>
              </div>
              <Plus className="w-4 h-4 text-[#C69367] shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
