import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSpeedKmh,
  computeWorkoutAnalytics,
  computeWorkoutStreak,
  validateCustomActivityInput,
  validateWorkoutEntry,
} from './workoutAnalytics';
import { WorkoutItem } from '../types/habit';
import { GYM_EXERCISES_BY_GROUP, PRESET_EXERCISES, normalizeWorkoutCategory } from '../data/workoutLibrary';

test('workout library includes all 7 gym muscle groups and core exercises', () => {
  assert.deepEqual(Object.keys(GYM_EXERCISES_BY_GROUP), [
    'Chest',
    'Back',
    'Shoulders',
    'Biceps',
    'Triceps',
    'Legs',
    'Abs',
  ]);
  assert.equal(GYM_EXERCISES_BY_GROUP.Chest.includes('Incline Bench Press'), true);
  assert.equal(GYM_EXERCISES_BY_GROUP.Legs.includes('Calf Raises'), true);
  assert.equal(PRESET_EXERCISES.some((e) => e.category === 'Calisthenics' && e.name === 'Muscle-ups'), true);
  assert.equal(PRESET_EXERCISES.some((e) => e.category === 'Sports Activities' && e.name === 'Cricket'), true);
  assert.equal(PRESET_EXERCISES.some((e) => e.category === 'Yoga' && e.name === 'Surya Namaskar'), true);
});

test('normalizeWorkoutCategory maps legacy types cleanly', () => {
  assert.equal(normalizeWorkoutCategory('Strength'), 'Gym Training');
  assert.equal(normalizeWorkoutCategory('Cardio'), 'Cardio & Running');
  assert.equal(normalizeWorkoutCategory('Yoga'), 'Yoga');
});

test('computeSpeedKmh calculates pace accurately', () => {
  assert.equal(computeSpeedKmh(10, 60), 10);
  assert.equal(computeSpeedKmh(5, 30), 10);
  assert.equal(computeSpeedKmh(0, 30), 0);
});

test('computeWorkoutAnalytics aggregates category distribution, PRs, and streak', () => {
  const workouts: WorkoutItem[] = [
    {
      id: 'w1',
      dateKey: '2026-12-31',
      workoutType: 'Gym Training',
      exerciseName: 'Bench Press',
      durationMinutes: 50,
      caloriesBurned: 380,
      completed: true,
      sets: [
        { reps: 8, weightKg: 80 },
        { reps: 6, weightKg: 90 },
      ],
      weightKg: 90,
    },
    {
      id: 'w2',
      dateKey: '2026-12-30',
      workoutType: 'Cardio & Running',
      exerciseName: 'Running',
      durationMinutes: 35,
      caloriesBurned: 410,
      completed: true,
      distanceKm: 6.2,
    },
    {
      id: 'w3',
      dateKey: '2026-12-29',
      workoutType: 'Yoga',
      exerciseName: 'Surya Namaskar',
      durationMinutes: 25,
      caloriesBurned: 110,
      completed: true,
    },
  ];
  assert.equal(computeWorkoutStreak(workouts, '2026-12-31'), 3);
  const analytics = computeWorkoutAnalytics(workouts, '2026-12-31');
  assert.equal(analytics.weeklyMinutes, 110);
  assert.equal(analytics.weeklyDistanceKm, 6.2);
  assert.equal(analytics.categoryDistribution.length, 3);
  assert.equal(analytics.records.some((r) => r.label === 'Heaviest Lift' && r.value === '90 kg'), true);
  assert.equal(analytics.records.some((r) => r.label === 'Longest Distance' && r.value === '6.2 km'), true);
});

test('validateWorkoutEntry enforces bounds on sets, weight, and distance', () => {
  const goodGym = validateWorkoutEntry({
    dateKey: '2026-12-31',
    workoutType: 'Gym Training',
    exerciseName: 'Bench Press',
    durationMinutes: 45,
    caloriesBurned: 300,
    completed: true,
    trackingType: 'sets_reps_weight',
    muscleGroup: 'Chest',
    sets: [{ reps: 10, weightKg: 60 }, { reps: 8, weightKg: 70 }],
  });
  assert.equal(goodGym.ok, true);
  if (goodGym.ok) {
    assert.equal(goodGym.value.weightKg, 70);
    assert.equal(goodGym.value.setsCount, 2);
  }

  const badWeight = validateWorkoutEntry({
    dateKey: '2026-12-31',
    workoutType: 'Gym Training',
    exerciseName: 'Squats',
    durationMinutes: 40,
    caloriesBurned: 280,
    completed: true,
    trackingType: 'sets_reps_weight',
    sets: [{ reps: 5, weightKg: -10 }],
  });
  assert.equal(badWeight.ok, false);

  const cardio = validateWorkoutEntry({
    dateKey: '2026-12-31',
    workoutType: 'Cardio & Running',
    exerciseName: 'Running',
    durationMinutes: 30,
    caloriesBurned: 350,
    completed: true,
    trackingType: 'distance_duration',
    distanceKm: 5,
  });
  assert.equal(cardio.ok, true);
  if (cardio.ok) assert.equal(cardio.value.speedKmh, 10);

  assert.equal(validateCustomActivityInput({ name: '  ', category: 'Yoga', trackingType: 'duration' }).ok, false);
  assert.equal(validateCustomActivityInput({ name: 'Ropeless Jump', category: 'HIIT Training', trackingType: 'duration' }).ok, true);
});
