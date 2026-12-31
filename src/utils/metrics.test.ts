import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateStreaks,
  calculateTaskProgress,
  calculateWaterPercentage,
  computeDayActivityLevel,
  computeFinanceSummary,
  computeSleepStats,
  computeWorkoutStats,
  validateSleepInput,
  validateTaskInput,
  validateTransactionInput,
  validateWorkoutInput,
} from './metrics';
import { computeSleepDurationHours, getMonthCalendarCells, shiftDateKey } from './dateUtils';
import { DEFAULT_SETTINGS, HabitStoreData } from '../types/habit';

function makeEmptyStore(): HabitStoreData {
  return {
    settings: { ...DEFAULT_SETTINGS },
    tasks: [],
    taskHistory: [],
    waterLogs: {},
    sleepLogs: {},
    workouts: [],
    customActivities: [],
    transactions: [],
  };
}

test('computeSleepDurationHours handles overnight rollover accurately', () => {
  assert.equal(computeSleepDurationHours('23:30', '07:00'), 7.5);
  assert.equal(computeSleepDurationHours('22:00', '06:30'), 8.5);
  assert.equal(computeSleepDurationHours('01:00', '08:00'), 7);
});

test('getMonthCalendarCells always returns multiples of 7', () => {
  const cells = getMonthCalendarCells(2026, 11); // December 2026
  assert.equal(cells.length % 7, 0);
  const currentMonthCells = cells.filter((c) => c.inCurrentMonth);
  assert.equal(currentMonthCells.length, 31);
});

test('calculateTaskProgress computes completed count and percent', () => {
  const tasks = [
    { id: '1', title: 'A', description: '', dateKey: '2026-12-31', completed: true, priority: 'high' as const, category: 'Focus' },
    { id: '2', title: 'B', description: '', dateKey: '2026-12-31', completed: false, priority: 'medium' as const, category: 'Health' },
    { id: '3', title: 'C', description: '', dateKey: '2026-12-30', completed: true, priority: 'low' as const, category: 'Home' },
  ];
  const progress = calculateTaskProgress(tasks, '2026-12-31');
  assert.equal(progress.total, 2);
  assert.equal(progress.completed, 1);
  assert.equal(progress.remaining, 1);
  assert.equal(progress.percent, 50);
});

test('calculateWaterPercentage clamps between 0 and 100', () => {
  assert.equal(calculateWaterPercentage(0, 8), 0);
  assert.equal(calculateWaterPercentage(6, 8), 75);
  assert.equal(calculateWaterPercentage(12, 8), 100);
});

test('calculateStreaks tracks current and longest consecutive active days', () => {
  const store = makeEmptyStore();
  const today = '2026-12-31';
  // 5-day streak ending today
  for (let i = 0; i < 5; i += 1) {
    const key = shiftDateKey(today, -i);
    store.waterLogs[key] = { dateKey: key, glasses: 8, goal: 8 };
  }
  // Older 7-day streak
  for (let i = 10; i < 17; i += 1) {
    const key = shiftDateKey(today, -i);
    store.sleepLogs[key] = {
      dateKey: key,
      bedtime: '23:00',
      wakeTime: '07:00',
      durationHours: 8,
      quality: 4,
      notes: '',
    };
  }
  assert.equal(computeDayActivityLevel(store, today) >= 1, true);
  const streaks = calculateStreaks(store, today, 60);
  assert.equal(streaks.currentStreak, 5);
  assert.equal(streaks.longestStreak, 7);
});

test('computeSleepStats calculates average and consistency', () => {
  const logs = {
    '2026-12-29': { dateKey: '2026-12-29', bedtime: '23:00', wakeTime: '07:00', durationHours: 8, quality: 5, notes: '' },
    '2026-12-30': { dateKey: '2026-12-30', bedtime: '23:00', wakeTime: '07:00', durationHours: 8, quality: 4, notes: '' },
    '2026-12-31': { dateKey: '2026-12-31', bedtime: '23:00', wakeTime: '07:00', durationHours: 8, quality: 5, notes: '' },
  };
  const stats = computeSleepStats(logs, '2026-12-31', 8);
  assert.equal(stats.avgHours, 8);
  assert.equal(stats.consistency, 100);
  assert.equal(stats.nightsLogged, 3);
});

test('computeWorkoutStats aggregates completed weekly workouts', () => {
  const workouts = [
    { id: '1', dateKey: '2026-12-31', workoutType: 'Strength' as const, exerciseName: 'Push', durationMinutes: 45, caloriesBurned: 320, completed: true },
    { id: '2', dateKey: '2026-12-30', workoutType: 'Cardio' as const, exerciseName: 'Run', durationMinutes: 30, caloriesBurned: 350, completed: false },
  ];
  const stats = computeWorkoutStats(workouts, '2026-12-31');
  assert.equal(stats.totalSessions, 1);
  assert.equal(stats.totalMinutes, 45);
  assert.equal(stats.totalCalories, 320);
});

test('computeFinanceSummary calculates totals, budget usage, and category breakdown', () => {
  const tx = [
    { id: '1', dateKey: '2026-12-01', type: 'income' as const, category: 'Salary', title: 'Pay', amount: 4000 },
    { id: '2', dateKey: '2026-12-05', type: 'expense' as const, category: 'Dining', title: 'Dinner', amount: 150 },
    { id: '3', dateKey: '2026-12-10', type: 'expense' as const, category: 'Groceries', title: 'Market', amount: 350 },
    { id: '4', dateKey: '2026-12-12', type: 'saving' as const, category: 'Investments', title: 'Index', amount: 600 },
  ];
  const summary = computeFinanceSummary(tx, '2026-12', 2000);
  assert.equal(summary.income, 4000);
  assert.equal(summary.expenses, 500);
  assert.equal(summary.savings, 600);
  assert.equal(summary.netBalance, 2900);
  assert.equal(summary.budgetUsedPercent, 25);
  assert.equal(summary.breakdown[0].category, 'Groceries');
  assert.equal(summary.breakdown[0].percent, 70);
});

test('validators reject empty or out-of-bounds payloads', () => {
  assert.equal(validateTaskInput({ title: '  ', description: '', dateKey: '2026-12-31', priority: 'high', category: 'Focus' }).ok, false);
  assert.equal(validateSleepInput({ dateKey: '2026-12-31', bedtime: 'bad', wakeTime: '07:00', quality: 4, notes: '' }).ok, false);
  assert.equal(validateWorkoutInput({ dateKey: '2026-12-31', workoutType: 'Strength', exerciseName: 'Squat', durationMinutes: 0, caloriesBurned: 200, completed: true }).ok, false);
  assert.equal(validateTransactionInput({ dateKey: '2026-12-31', type: 'expense', category: 'Dining', title: 'Coffee', amount: -5 }).ok, false);
  assert.equal(validateTransactionInput({ dateKey: '2026-12-31', type: 'expense', category: 'Dining', title: 'Coffee', amount: 5.5 }).ok, true);
});
