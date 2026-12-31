import {
  CustomActivity,
  SCHEMA_LIMITS,
  WORKOUT_CATEGORIES,
  WorkoutCategory,
  WorkoutItem,
  WorkoutSet,
  WorkoutTrackingType,
} from '../types/habit';
import {
  formatShortDate,
  formatWeekdayShort,
  getLastNDaysKeys,
  getMonthKey,
  shiftDateKey,
} from './dateUtils';
import { normalizeWorkoutCategory } from '../data/workoutLibrary';
import { ValidationResult } from './metrics';

export function computeSpeedKmh(distanceKm: number, durationMinutes: number): number {
  if (!distanceKm || distanceKm <= 0 || !durationMinutes || durationMinutes <= 0) return 0;
  const hours = durationMinutes / 60;
  return Math.round((distanceKm / hours) * 10) / 10;
}

export interface WorkoutSeriesPoint {
  dateKey: string;
  label: string;
  minutes: number;
  calories: number;
  distanceKm: number;
  sessions: number;
}

export interface CategoryDistributionItem {
  category: WorkoutCategory;
  sessions: number;
  minutes: number;
  calories: number;
  percent: number;
}

export interface PersonalRecordItem {
  label: string;
  value: string;
  detail: string;
}

export function computeWorkoutStreak(workouts: WorkoutItem[], todayKey: string, lookback = 120): number {
  const activeDates = new Set(workouts.filter((w) => w.completed).map((w) => w.dateKey));
  if (activeDates.size === 0) return 0;
  let cursor = activeDates.has(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  let streak = 0;
  for (let i = 0; i < lookback; i += 1) {
    if (activeDates.has(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeWorkoutAnalytics(workouts: WorkoutItem[], referenceDateKey: string) {
  const weekKeys = getLastNDaysKeys(referenceDateKey, 7);
  const weekSet = new Set(weekKeys);
  const monthKey = getMonthKey(referenceDateKey);
  const last30Keys = getLastNDaysKeys(referenceDateKey, 30);

  const completedAll = workouts.filter((w) => w.completed);
  const todayActivities = workouts.filter((w) => w.dateKey === referenceDateKey);
  const weeklyCompleted = completedAll.filter((w) => weekSet.has(w.dateKey));
  const monthlyCompleted = completedAll.filter((w) => getMonthKey(w.dateKey) === monthKey);

  const weeklySeries: WorkoutSeriesPoint[] = weekKeys.map((key) => {
    const items = completedAll.filter((w) => w.dateKey === key);
    return {
      dateKey: key,
      label: formatWeekdayShort(key),
      minutes: items.reduce((s, w) => s + w.durationMinutes, 0),
      calories: items.reduce((s, w) => s + w.caloriesBurned, 0),
      distanceKm: Math.round(items.reduce((s, w) => s + (w.distanceKm || 0), 0) * 10) / 10,
      sessions: items.length,
    };
  });

  // Group last 30 days into 5 compact 6-day or daily points — daily 30 works great on Recharts bar chart
  const monthlySeries: WorkoutSeriesPoint[] = last30Keys.map((key) => {
    const items = completedAll.filter((w) => w.dateKey === key);
    return {
      dateKey: key,
      label: formatShortDate(key).replace(/\s+/, ' '),
      minutes: items.reduce((s, w) => s + w.durationMinutes, 0),
      calories: items.reduce((s, w) => s + w.caloriesBurned, 0),
      distanceKm: Math.round(items.reduce((s, w) => s + (w.distanceKm || 0), 0) * 10) / 10,
      sessions: items.length,
    };
  });

  const weeklyMinutes = weeklyCompleted.reduce((s, w) => s + w.durationMinutes, 0);
  const weeklyCalories = weeklyCompleted.reduce((s, w) => s + w.caloriesBurned, 0);
  const weeklyDistanceKm =
    Math.round(weeklyCompleted.reduce((s, w) => s + (w.distanceKm || 0), 0) * 10) / 10;

  const monthlyMinutes = monthlyCompleted.reduce((s, w) => s + w.durationMinutes, 0);
  const monthlyCalories = monthlyCompleted.reduce((s, w) => s + w.caloriesBurned, 0);
  const weeklyActiveDays = new Set(weeklyCompleted.map((w) => w.dateKey)).size;
  const monthlyActiveDays = new Set(monthlyCompleted.map((w) => w.dateKey)).size;
  const streak = computeWorkoutStreak(workouts, referenceDateKey);

  // Category distribution across all completed workouts
  const catMap = new Map<WorkoutCategory, { sessions: number; minutes: number; calories: number }>();
  for (const w of completedAll) {
    const cat = normalizeWorkoutCategory(w.workoutType);
    const prev = catMap.get(cat) || { sessions: 0, minutes: 0, calories: 0 };
    catMap.set(cat, {
      sessions: prev.sessions + 1,
      minutes: prev.minutes + w.durationMinutes,
      calories: prev.calories + w.caloriesBurned,
    });
  }

  const totalSessions = completedAll.length;
  const categoryDistribution: CategoryDistributionItem[] = Array.from(catMap.entries())
    .map(([category, vals]) => ({
      category,
      ...vals,
      percent: totalSessions === 0 ? 0 : Math.round((vals.sessions / totalSessions) * 100),
    }))
    .sort((a, b) => b.sessions - a.sessions || b.minutes - a.minutes);

  // Personal Records
  const records: PersonalRecordItem[] = [];
  let maxWeight = { weight: 0, name: '', dateKey: '' };
  let maxDistance = { distance: 0, name: '', dateKey: '' };
  let longestSession = { minutes: 0, name: '', dateKey: '' };
  let maxCalories = { calories: 0, name: '', dateKey: '' };

  for (const w of completedAll) {
    const setMax = w.sets?.reduce((m, s) => Math.max(m, s.weightKg), 0) || 0;
    const candidateWeight = Math.max(w.weightKg || 0, setMax);
    if (candidateWeight > maxWeight.weight) {
      maxWeight = { weight: candidateWeight, name: w.exerciseName, dateKey: w.dateKey };
    }
    if ((w.distanceKm || 0) > maxDistance.distance) {
      maxDistance = { distance: w.distanceKm || 0, name: w.exerciseName, dateKey: w.dateKey };
    }
    if (w.durationMinutes > longestSession.minutes) {
      longestSession = { minutes: w.durationMinutes, name: w.exerciseName, dateKey: w.dateKey };
    }
    if (w.caloriesBurned > maxCalories.calories) {
      maxCalories = { calories: w.caloriesBurned, name: w.exerciseName, dateKey: w.dateKey };
    }
  }

  if (maxWeight.weight > 0) {
    records.push({
      label: 'Heaviest Lift',
      value: `${maxWeight.weight} kg`,
      detail: `${maxWeight.name} · ${formatShortDate(maxWeight.dateKey)}`,
    });
  }
  if (maxDistance.distance > 0) {
    records.push({
      label: 'Longest Distance',
      value: `${maxDistance.distance} km`,
      detail: `${maxDistance.name} · ${formatShortDate(maxDistance.dateKey)}`,
    });
  }
  if (longestSession.minutes > 0) {
    records.push({
      label: 'Longest Session',
      value: `${longestSession.minutes} min`,
      detail: `${longestSession.name} · ${formatShortDate(longestSession.dateKey)}`,
    });
  }
  if (maxCalories.calories > 0) {
    records.push({
      label: 'Peak Calorie Burn',
      value: `${maxCalories.calories.toLocaleString()} kcal`,
      detail: `${maxCalories.name} · ${formatShortDate(maxCalories.dateKey)}`,
    });
  }

  return {
    todayActivities,
    weeklyCompleted,
    monthlyCompleted,
    weeklySeries,
    monthlySeries,
    weeklyMinutes,
    weeklyCalories,
    weeklyDistanceKm,
    monthlyMinutes,
    monthlyCalories,
    weeklyActiveDays,
    monthlyActiveDays,
    streak,
    totalCompleted: totalSessions,
    totalDurationAll: completedAll.reduce((s, w) => s + w.durationMinutes, 0),
    categoryDistribution,
    records,
  };
}

export function validateWorkoutEntry(input: {
  dateKey: string;
  workoutType: WorkoutCategory;
  exerciseName: string;
  durationMinutes: number;
  caloriesBurned: number;
  completed: boolean;
  muscleGroup?: string;
  trackingType: WorkoutTrackingType;
  sets?: WorkoutSet[];
  distanceKm?: number;
  notes?: string;
}): ValidationResult<Omit<WorkoutItem, 'id'>> {
  if (!SCHEMA_LIMITS.dateKeyPattern.test(input.dateKey)) {
    return { ok: false, error: 'Please select a valid workout date.' };
  }
  if (!WORKOUT_CATEGORIES.includes(input.workoutType)) {
    return { ok: false, error: 'Please select a valid fitness category.' };
  }
  const exerciseName = input.exerciseName.trim();
  if (!exerciseName) {
    return { ok: false, error: 'Please enter or select an activity name.' };
  }
  if (exerciseName.length > SCHEMA_LIMITS.workoutNameMax) {
    return { ok: false, error: `Activity name must be under ${SCHEMA_LIMITS.workoutNameMax} characters.` };
  }

  const durationMinutes = Math.round(Number(input.durationMinutes));
  if (
    Number.isNaN(durationMinutes) ||
    durationMinutes < SCHEMA_LIMITS.workoutDurationMin ||
    durationMinutes > SCHEMA_LIMITS.workoutDurationMax
  ) {
    return { ok: false, error: 'Duration must be between 1 and 480 minutes.' };
  }

  const caloriesBurned = Math.round(Number(input.caloriesBurned || 0));
  if (
    Number.isNaN(caloriesBurned) ||
    caloriesBurned < SCHEMA_LIMITS.workoutCaloriesMin ||
    caloriesBurned > SCHEMA_LIMITS.workoutCaloriesMax
  ) {
    return { ok: false, error: 'Calories must be between 0 and 5,000.' };
  }

  const clean: Omit<WorkoutItem, 'id'> = {
    dateKey: input.dateKey,
    workoutType: input.workoutType,
    exerciseName,
    durationMinutes,
    caloriesBurned,
    completed: Boolean(input.completed),
    trackingType: input.trackingType,
  };

  if (input.muscleGroup && input.muscleGroup.trim()) {
    clean.muscleGroup = input.muscleGroup.trim().slice(0, SCHEMA_LIMITS.workoutMuscleGroupMax);
  }

  if (input.trackingType === 'sets_reps_weight' && input.sets && input.sets.length > 0) {
    if (input.sets.length > SCHEMA_LIMITS.workoutMaxSets) {
      return { ok: false, error: `Maximum ${SCHEMA_LIMITS.workoutMaxSets} sets per activity.` };
    }
    const cleanSets: WorkoutSet[] = [];
    for (const s of input.sets) {
      const reps = Math.round(Number(s.reps));
      const weightKg = Math.round(Number(s.weightKg || 0) * 10) / 10;
      if (Number.isNaN(reps) || reps < 1 || reps > SCHEMA_LIMITS.workoutMaxReps) {
        return { ok: false, error: 'Each set must have between 1 and 500 reps.' };
      }
      if (Number.isNaN(weightKg) || weightKg < 0 || weightKg > SCHEMA_LIMITS.workoutMaxWeightKg) {
        return { ok: false, error: 'Weight must be between 0 and 1,000 kg.' };
      }
      cleanSets.push({ reps, weightKg });
    }
    clean.sets = cleanSets;
    clean.setsCount = cleanSets.length;
    clean.reps = Math.max(...cleanSets.map((s) => s.reps));
    clean.weightKg = Math.max(...cleanSets.map((s) => s.weightKg));
  }

  if (input.trackingType === 'distance_duration' && input.distanceKm !== undefined && input.distanceKm !== null) {
    const dist = Math.round(Number(input.distanceKm) * 100) / 100;
    if (Number.isNaN(dist) || dist < 0 || dist > SCHEMA_LIMITS.workoutMaxDistanceKm) {
      return { ok: false, error: 'Distance must be between 0 and 500 km.' };
    }
    if (dist > 0) {
      clean.distanceKm = dist;
      clean.speedKmh = computeSpeedKmh(dist, durationMinutes);
    }
  }

  if (input.notes && input.notes.trim()) {
    clean.notes = input.notes.trim().slice(0, SCHEMA_LIMITS.workoutNotesMax);
  }

  return { ok: true, value: clean };
}

export function validateCustomActivityInput(input: {
  name: string;
  category: WorkoutCategory;
  trackingType: WorkoutTrackingType;
  muscleGroup?: string;
}): ValidationResult<Omit<CustomActivity, 'id'>> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'Enter a custom activity name.' };
  if (name.length > SCHEMA_LIMITS.workoutNameMax) {
    return { ok: false, error: `Name must be under ${SCHEMA_LIMITS.workoutNameMax} characters.` };
  }
  if (!WORKOUT_CATEGORIES.includes(input.category)) {
    return { ok: false, error: 'Choose a valid fitness category.' };
  }
  if (!['sets_reps_weight', 'distance_duration', 'duration', 'sports'].includes(input.trackingType)) {
    return { ok: false, error: 'Choose a valid tracking type.' };
  }
  const value: Omit<CustomActivity, 'id'> = {
    name,
    category: input.category,
    trackingType: input.trackingType,
  };
  if (input.muscleGroup && input.muscleGroup.trim()) {
    value.muscleGroup = input.muscleGroup.trim().slice(0, SCHEMA_LIMITS.workoutMuscleGroupMax);
  }
  return { ok: true, value };
}
