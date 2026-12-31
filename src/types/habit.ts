export type Priority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'done' | 'incomplete' | 'skipped';
export type TaskRecurrence = 'none' | 'daily' | 'weekdays' | 'weekly';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'INR';
export type WorkoutCategory =
  | 'Gym Training'
  | 'Home Workout'
  | 'Calisthenics'
  | 'Cardio & Running'
  | 'Yoga'
  | 'Stretching & Mobility'
  | 'Sports Activities'
  | 'Cycling'
  | 'Swimming'
  | 'Dance & Aerobics'
  | 'HIIT Training'
  | 'Functional Training';

export type LegacyWorkoutType = 'Strength' | 'Cardio' | 'Mobility' | 'HIIT' | 'Walk' | 'Sports';
export type WorkoutType = WorkoutCategory | LegacyWorkoutType;
export type WorkoutTrackingType = 'sets_reps_weight' | 'distance_duration' | 'duration' | 'sports';

export interface WorkoutSet {
  reps: number;
  weightKg: number;
}

export interface CustomActivity {
  id: string;
  name: string;
  category: WorkoutCategory;
  trackingType: WorkoutTrackingType;
  muscleGroup?: string;
}

export type TransactionType = 'income' | 'expense' | 'saving';
export type AppView = 'overview' | 'tasks' | 'hydration' | 'calendar' | 'sleep' | 'workouts' | 'finance';

export const WORKOUT_CATEGORIES: WorkoutCategory[] = [
  'Gym Training',
  'Home Workout',
  'Calisthenics',
  'Cardio & Running',
  'Yoga',
  'Stretching & Mobility',
  'Sports Activities',
  'Cycling',
  'Swimming',
  'Dance & Aerobics',
  'HIIT Training',
  'Functional Training',
];

export const WORKOUT_TYPES: WorkoutType[] = WORKOUT_CATEGORIES;
export const CURRENCY_CODES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'INR'];
export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
};

export const TASK_STATUSES: TaskStatus[] = ['pending', 'done', 'incomplete', 'skipped'];
export const TASK_RECURRENCES: TaskRecurrence[] = ['none', 'daily', 'weekdays', 'weekly'];
export const TASK_CATEGORIES = ['Focus', 'Health', 'Personal', 'Finance', 'Learning', 'Home'];
export const EXPENSE_CATEGORIES = ['Dining', 'Groceries', 'Transport', 'Wellness', 'Utilities', 'Subscriptions', 'Shopping', 'Other'];
export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Dividend', 'Gift', 'Refund', 'Other'];
export const SAVING_CATEGORIES = ['Emergency', 'Investments', 'Travel', 'Goal Vault', 'Other'];

/**
 * Validation limits synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const SCHEMA_LIMITS = {
  displayNameMax: 80,
  waterGoalMin: 1,
  waterGoalMax: 30,
  waterGlassesMin: 0,
  waterGlassesMax: 40,
  sleepGoalMin: 3,
  sleepGoalMax: 14,
  sleepDurationMin: 0.5,
  sleepDurationMax: 18,
  sleepQualityMin: 1,
  sleepQualityMax: 5,
  sleepNotesMax: 240,
  budgetMin: 0,
  budgetMax: 1000000,
  taskTitleMax: 120,
  taskDescMax: 400,
  taskCategoryMax: 32,
  workoutNameMax: 80,
  workoutDurationMin: 1,
  workoutDurationMax: 480,
  workoutCaloriesMin: 0,
  workoutCaloriesMax: 5000,
  workoutMaxSets: 25,
  workoutMaxReps: 500,
  workoutMaxWeightKg: 1000,
  workoutMaxDistanceKm: 500,
  workoutNotesMax: 300,
  workoutMuscleGroupMax: 40,
  txCategoryMax: 40,
  txTitleMax: 80,
  txAmountMin: 0.01,
  txAmountMax: 1000000,
  dateKeyPattern: /^\d{4}-\d{2}-\d{2}$/,
  timePattern: /^\d{2}:\d{2}$/,
} as const;

export interface UserSettings {
  displayName: string;
  waterGoal: number;
  sleepGoalHours: number;
  monthlyBudget: number;
  currency: CurrencyCode;
  seedLoaded: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  dateKey: string;
  completed: boolean;
  priority: Priority;
  category: string;
  status?: TaskStatus;
  recurrence?: TaskRecurrence;
  updatedAt?: string;
}

export interface TaskHistoryEntry {
  id: string;
  taskId: string;
  taskTitle: string;
  dateKey: string;
  previousStatus: TaskStatus | null;
  newStatus: TaskStatus;
  changedAt: string;
}

export interface WaterLog {
  dateKey: string;
  glasses: number;
  goal: number;
}

export interface SleepLog {
  dateKey: string;
  bedtime: string;
  wakeTime: string;
  durationHours: number;
  quality: number;
  notes: string;
}

export interface WorkoutItem {
  id: string;
  dateKey: string;
  workoutType: WorkoutType;
  exerciseName: string;
  durationMinutes: number;
  caloriesBurned: number;
  completed: boolean;
  muscleGroup?: string;
  trackingType?: WorkoutTrackingType;
  sets?: WorkoutSet[];
  setsCount?: number;
  reps?: number;
  weightKg?: number;
  distanceKm?: number;
  speedKmh?: number;
  notes?: string;
}

export interface FinanceTransaction {
  id: string;
  dateKey: string;
  type: TransactionType;
  category: string;
  title: string;
  amount: number;
}

export interface HabitStoreData {
  settings: UserSettings;
  tasks: TaskItem[];
  taskHistory: TaskHistoryEntry[];
  waterLogs: Record<string, WaterLog>;
  sleepLogs: Record<string, SleepLog>;
  workouts: WorkoutItem[];
  customActivities: CustomActivity[];
  transactions: FinanceTransaction[];
}

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: '',
  waterGoal: 8,
  sleepGoalHours: 8,
  monthlyBudget: 0,
  currency: 'USD',
  seedLoaded: false,
};
