import {
  CURRENCY_SYMBOLS,
  CurrencyCode,
  FinanceTransaction,
  HabitStoreData,
  Priority,
  SCHEMA_LIMITS,
  SleepLog,
  TaskItem,
  TransactionType,
  WORKOUT_TYPES,
  WorkoutItem,
  WorkoutType,
} from '../types/habit';
import {
  formatWeekdayShort,
  getLastNDaysKeys,
  getMonthKey,
  shiftDateKey,
  computeSleepDurationHours,
} from './dateUtils';

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const symbol = CURRENCY_SYMBOLS[currency] || '$';
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${amount < 0 ? '-' : ''}${symbol}${formatted}`;
}

export function calculateTaskProgress(tasks: TaskItem[], dateKey: string) {
  const dayTasks = tasks.filter((t) => t.dateKey === dateKey);
  const completed = dayTasks.filter((t) => (t.status ? t.status === 'done' : t.completed)).length;
  const total = dayTasks.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, remaining: total - completed, percent, dayTasks };
}

export function calculateWaterPercentage(glasses: number, goal: number): number {
  if (goal <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((glasses / goal) * 100)));
}

/**
 * Computes an activity level 0..4 for a single day across the four daily habit pillars:
 * tasks, water intake, sleep log, and workouts.
 */
export function computeDayActivityLevel(data: HabitStoreData, dateKey: string): number {
  let score = 0;

  const taskProg = calculateTaskProgress(data.tasks, dateKey);
  if (taskProg.total > 0 && taskProg.completed > 0) {
    score += taskProg.percent >= 70 ? 1 : 0.6;
  }

  const water = data.waterLogs[dateKey];
  if (water && water.glasses > 0) {
    score += water.glasses >= (water.goal || data.settings.waterGoal) ? 1 : 0.5;
  }

  const sleep = data.sleepLogs[dateKey];
  if (sleep && sleep.durationHours >= 5) {
    score += sleep.durationHours >= data.settings.sleepGoalHours - 1 ? 1 : 0.6;
  }

  const dayWorkouts = data.workouts.filter((w) => w.dateKey === dateKey && w.completed);
  if (dayWorkouts.length > 0) {
    score += 1;
  }

  if (score === 0) return 0;
  if (score < 1.3) return 1;
  if (score < 2.3) return 2;
  if (score < 3.3) return 3;
  return 4;
}

export function buildActivityMap(data: HabitStoreData, dateKeys: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const key of dateKeys) {
    map[key] = computeDayActivityLevel(data, key);
  }
  return map;
}

export function calculateStreaks(
  data: HabitStoreData,
  todayKey: string,
  lookbackDays = 120
): { currentStreak: number; longestStreak: number; completedDaysThisMonth: number; totalActiveDays: number } {
  const keys = getLastNDaysKeys(todayKey, lookbackDays);
  const levels = keys.map((key) => ({ key, level: computeDayActivityLevel(data, key) }));

  let longestStreak = 0;
  let running = 0;
  let totalActiveDays = 0;

  for (const entry of levels) {
    if (entry.level >= 2) {
      running += 1;
      totalActiveDays += 1;
      if (running > longestStreak) longestStreak = running;
    } else if (entry.level >= 1) {
      running += 1;
      totalActiveDays += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  const todayLevel = computeDayActivityLevel(data, todayKey);
  let cursor = todayLevel >= 1 ? todayKey : shiftDateKey(todayKey, -1);

  for (let i = 0; i < lookbackDays; i += 1) {
    if (computeDayActivityLevel(data, cursor) >= 1) {
      currentStreak += 1;
      cursor = shiftDateKey(cursor, -1);
    } else {
      break;
    }
  }

  const currentMonth = getMonthKey(todayKey);
  const completedDaysThisMonth = levels.filter(
    (entry) => getMonthKey(entry.key) === currentMonth && entry.level >= 1
  ).length;

  return { currentStreak, longestStreak, completedDaysThisMonth, totalActiveDays };
}

export interface SleepChartPoint {
  dateKey: string;
  label: string;
  hours: number;
  quality: number;
  goal: number;
}

export function computeSleepStats(
  sleepLogs: Record<string, SleepLog>,
  referenceDateKey: string,
  goalHours: number
) {
  const weekKeys = getLastNDaysKeys(referenceDateKey, 7);
  const series: SleepChartPoint[] = weekKeys.map((key) => {
    const log = sleepLogs[key];
    return {
      dateKey: key,
      label: formatWeekdayShort(key),
      hours: log ? log.durationHours : 0,
      quality: log ? log.quality : 0,
      goal: goalHours,
    };
  });

  const logged = series.filter((pt) => pt.hours > 0);
  const avgHours =
    logged.length === 0
      ? 0
      : Math.round((logged.reduce((sum, pt) => sum + pt.hours, 0) / logged.length) * 10) / 10;

  const avgQuality =
    logged.length === 0
      ? 0
      : Math.round((logged.reduce((sum, pt) => sum + pt.quality, 0) / logged.length) * 10) / 10;

  // Consistency: 100 minus scaled standard deviation from logged mean
  let consistency = 0;
  if (logged.length >= 2) {
    const mean = avgHours;
    const variance =
      logged.reduce((acc, pt) => acc + Math.pow(pt.hours - mean, 2), 0) / logged.length;
    const stdDev = Math.sqrt(variance);
    consistency = Math.max(0, Math.min(100, Math.round(100 - stdDev * 22)));
  } else if (logged.length === 1) {
    consistency = 100;
  }

  return { series, avgHours, avgQuality, consistency, nightsLogged: logged.length };
}

export interface WorkoutChartPoint {
  dateKey: string;
  label: string;
  minutes: number;
  calories: number;
  sessions: number;
}

export function computeWorkoutStats(workouts: WorkoutItem[], referenceDateKey: string) {
  const weekKeys = getLastNDaysKeys(referenceDateKey, 7);
  const weekSet = new Set(weekKeys);

  const series: WorkoutChartPoint[] = weekKeys.map((key) => {
    const dayItems = workouts.filter((w) => w.dateKey === key && w.completed);
    return {
      dateKey: key,
      label: formatWeekdayShort(key),
      minutes: dayItems.reduce((sum, w) => sum + w.durationMinutes, 0),
      calories: dayItems.reduce((sum, w) => sum + w.caloriesBurned, 0),
      sessions: dayItems.length,
    };
  });

  const weeklyCompleted = workouts.filter((w) => weekSet.has(w.dateKey) && w.completed);
  const totalMinutes = weeklyCompleted.reduce((sum, w) => sum + w.durationMinutes, 0);
  const totalCalories = weeklyCompleted.reduce((sum, w) => sum + w.caloriesBurned, 0);
  const totalSessions = weeklyCompleted.length;

  return { series, totalMinutes, totalCalories, totalSessions };
}

export interface CategoryBreakdownItem {
  category: string;
  amount: number;
  percent: number;
}

export function computeFinanceSummary(
  transactions: FinanceTransaction[],
  monthKey: string,
  monthlyBudget: number
) {
  const monthTx = transactions.filter((t) => getMonthKey(t.dateKey) === monthKey);
  const income = roundMoney(
    monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  );
  const expenses = roundMoney(
    monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  );
  const savings = roundMoney(
    monthTx.filter((t) => t.type === 'saving').reduce((s, t) => s + t.amount, 0)
  );
  const netBalance = roundMoney(income - expenses - savings);
  const remainingBudget = roundMoney(monthlyBudget - expenses);
  const budgetUsedPercent =
    monthlyBudget <= 0 ? 0 : Math.min(100, Math.round((expenses / monthlyBudget) * 100));

  const categoryTotals: Record<string, number> = {};
  for (const tx of monthTx) {
    if (tx.type !== 'expense') continue;
    categoryTotals[tx.category] = roundMoney((categoryTotals[tx.category] || 0) + tx.amount);
  }

  const breakdown: CategoryBreakdownItem[] = Object.entries(categoryTotals)
    .map(([category, amount]) => ({
      category,
      amount,
      percent: expenses <= 0 ? 0 : Math.round((amount / expenses) * 100),
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    income,
    expenses,
    savings,
    netBalance,
    remainingBudget,
    budgetUsedPercent,
    overBudget: monthlyBudget > 0 && expenses > monthlyBudget,
    breakdown,
    monthTransactions: [...monthTx].sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
  };
}

function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function validateTaskInput(input: {
  title: string;
  description: string;
  dateKey: string;
  priority: Priority;
  category: string;
}): ValidationResult<{
  title: string;
  description: string;
  dateKey: string;
  priority: Priority;
  category: string;
}> {
  const title = input.title.trim();
  const description = input.description.trim();
  const category = input.category.trim() || 'Focus';

  if (!title) return { ok: false, error: 'Please enter a task title.' };
  if (title.length > SCHEMA_LIMITS.taskTitleMax) {
    return { ok: false, error: `Title must be under ${SCHEMA_LIMITS.taskTitleMax} characters.` };
  }
  if (description.length > SCHEMA_LIMITS.taskDescMax) {
    return { ok: false, error: `Description must be under ${SCHEMA_LIMITS.taskDescMax} characters.` };
  }
  if (!SCHEMA_LIMITS.dateKeyPattern.test(input.dateKey)) {
    return { ok: false, error: 'Please choose a valid date.' };
  }
  if (!['low', 'medium', 'high'].includes(input.priority)) {
    return { ok: false, error: 'Please choose a valid priority.' };
  }
  if (category.length > SCHEMA_LIMITS.taskCategoryMax) {
    return { ok: false, error: 'Category name is too long.' };
  }
  return { ok: true, value: { title, description, dateKey: input.dateKey, priority: input.priority, category } };
}

export function validateSleepInput(input: {
  dateKey: string;
  bedtime: string;
  wakeTime: string;
  quality: number;
  notes: string;
}): ValidationResult<SleepLog> {
  if (!SCHEMA_LIMITS.dateKeyPattern.test(input.dateKey)) {
    return { ok: false, error: 'Invalid date selected.' };
  }
  if (!SCHEMA_LIMITS.timePattern.test(input.bedtime) || !SCHEMA_LIMITS.timePattern.test(input.wakeTime)) {
    return { ok: false, error: 'Enter valid bedtime and wake-up times.' };
  }
  const durationHours = computeSleepDurationHours(input.bedtime, input.wakeTime);
  if (durationHours < SCHEMA_LIMITS.sleepDurationMin || durationHours > SCHEMA_LIMITS.sleepDurationMax) {
    return { ok: false, error: 'Sleep duration must be between 0.5 and 18 hours.' };
  }
  const quality = Math.round(Number(input.quality));
  if (Number.isNaN(quality) || quality < SCHEMA_LIMITS.sleepQualityMin || quality > SCHEMA_LIMITS.sleepQualityMax) {
    return { ok: false, error: 'Sleep quality must be between 1 and 5.' };
  }
  const notes = input.notes.trim().slice(0, SCHEMA_LIMITS.sleepNotesMax);
  return {
    ok: true,
    value: {
      dateKey: input.dateKey,
      bedtime: input.bedtime,
      wakeTime: input.wakeTime,
      durationHours,
      quality,
      notes,
    },
  };
}

export function validateWorkoutInput(input: {
  dateKey: string;
  workoutType: WorkoutType;
  exerciseName: string;
  durationMinutes: number;
  caloriesBurned: number;
  completed: boolean;
}): ValidationResult<Omit<WorkoutItem, 'id'>> {
  if (!SCHEMA_LIMITS.dateKeyPattern.test(input.dateKey)) {
    return { ok: false, error: 'Invalid workout date.' };
  }
  const validTypes = [...WORKOUT_TYPES, 'Strength', 'Cardio', 'Mobility', 'HIIT', 'Walk', 'Sports'];
  if (!validTypes.includes(input.workoutType)) {
    return { ok: false, error: 'Choose a valid workout type.' };
  }
  const exerciseName = input.exerciseName.trim();
  if (!exerciseName) return { ok: false, error: 'Enter an exercise or session name.' };
  if (exerciseName.length > SCHEMA_LIMITS.workoutNameMax) {
    return { ok: false, error: 'Exercise name is too long.' };
  }
  const durationMinutes = Math.round(Number(input.durationMinutes));
  if (
    Number.isNaN(durationMinutes) ||
    durationMinutes < SCHEMA_LIMITS.workoutDurationMin ||
    durationMinutes > SCHEMA_LIMITS.workoutDurationMax
  ) {
    return { ok: false, error: 'Duration must be between 1 and 480 minutes.' };
  }
  const caloriesBurned = Math.round(Number(input.caloriesBurned));
  if (
    Number.isNaN(caloriesBurned) ||
    caloriesBurned < SCHEMA_LIMITS.workoutCaloriesMin ||
    caloriesBurned > SCHEMA_LIMITS.workoutCaloriesMax
  ) {
    return { ok: false, error: 'Calories must be between 0 and 5,000.' };
  }
  return {
    ok: true,
    value: {
      dateKey: input.dateKey,
      workoutType: input.workoutType,
      exerciseName,
      durationMinutes,
      caloriesBurned,
      completed: Boolean(input.completed),
    },
  };
}

export function validateTransactionInput(input: {
  dateKey: string;
  type: TransactionType;
  category: string;
  title: string;
  amount: number;
}): ValidationResult<Omit<FinanceTransaction, 'id'>> {
  if (!SCHEMA_LIMITS.dateKeyPattern.test(input.dateKey)) {
    return { ok: false, error: 'Invalid transaction date.' };
  }
  if (!['income', 'expense', 'saving'].includes(input.type)) {
    return { ok: false, error: 'Choose a valid transaction type.' };
  }
  const title = input.title.trim();
  if (!title) return { ok: false, error: 'Enter a description for this entry.' };
  if (title.length > SCHEMA_LIMITS.txTitleMax) {
    return { ok: false, error: 'Title is too long.' };
  }
  const category = input.category.trim() || 'Other';
  if (category.length > SCHEMA_LIMITS.txCategoryMax) {
    return { ok: false, error: 'Category name is too long.' };
  }
  const amount = roundMoney(Number(input.amount));
  if (
    Number.isNaN(amount) ||
    amount < SCHEMA_LIMITS.txAmountMin ||
    amount > SCHEMA_LIMITS.txAmountMax
  ) {
    return { ok: false, error: 'Enter a positive amount up to 1,000,000.' };
  }
  return {
    ok: true,
    value: {
      dateKey: input.dateKey,
      type: input.type,
      category,
      title,
      amount,
    },
  };
}
