import { WorkoutCategory, WorkoutTrackingType } from '../types/habit';

export interface PresetExercise {
  name: string;
  category: WorkoutCategory;
  muscleGroup?: string;
  trackingType: WorkoutTrackingType;
  defaultDuration: number;
  defaultCalories: number;
}

export const WORKOUT_CATEGORY_META: Record<
  WorkoutCategory,
  {
    shortLabel: string;
    trackingType: WorkoutTrackingType;
    description: string;
  }
> = {
  'Gym Training': {
    shortLabel: 'Gym',
    trackingType: 'sets_reps_weight',
    description: 'Strength & hypertrophy organized by muscle group.',
  },
  'Home Workout': {
    shortLabel: 'Home',
    trackingType: 'sets_reps_weight',
    description: 'Bodyweight conditioning with minimal equipment.',
  },
  Calisthenics: {
    shortLabel: 'Calisthenics',
    trackingType: 'sets_reps_weight',
    description: 'Skill progressions and bodyweight strength.',
  },
  'Cardio & Running': {
    shortLabel: 'Cardio',
    trackingType: 'distance_duration',
    description: 'Distance, duration, speed, and calorie burn.',
  },
  Yoga: {
    shortLabel: 'Yoga',
    trackingType: 'duration',
    description: 'Flows, postures, and mindful breathwork.',
  },
  'Stretching & Mobility': {
    shortLabel: 'Mobility',
    trackingType: 'duration',
    description: 'Joint range of motion and recovery routines.',
  },
  'Sports Activities': {
    shortLabel: 'Sports',
    trackingType: 'sports',
    description: 'Matches, practice sessions, and performance notes.',
  },
  Cycling: {
    shortLabel: 'Cycling',
    trackingType: 'distance_duration',
    description: 'Road rides, indoor cycling, and endurance pacing.',
  },
  Swimming: {
    shortLabel: 'Swimming',
    trackingType: 'distance_duration',
    description: 'Lap sessions, open-water swims, and drills.',
  },
  'Dance & Aerobics': {
    shortLabel: 'Dance',
    trackingType: 'duration',
    description: 'Rhythmic cardio and aerobic movement sessions.',
  },
  'HIIT Training': {
    shortLabel: 'HIIT',
    trackingType: 'sets_reps_weight',
    description: 'High-intensity interval circuits and sprints.',
  },
  'Functional Training': {
    shortLabel: 'Functional',
    trackingType: 'sets_reps_weight',
    description: 'Kettlebell, sled, core, and full-body movement.',
  },
};

export const GYM_MUSCLE_GROUPS = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Abs',
] as const;

export const GYM_EXERCISES_BY_GROUP: Record<string, string[]> = {
  Chest: [
    'Push-ups',
    'Bench Press',
    'Incline Bench Press',
    'Dumbbell Press',
    'Chest Fly',
    'Cable Crossover',
  ],
  Back: ['Pull-ups', 'Lat Pulldown', 'Seated Row', 'Barbell Row', 'Deadlift'],
  Shoulders: [
    'Shoulder Press',
    'Arnold Press',
    'Lateral Raises',
    'Front Raises',
    'Rear Delt Fly',
  ],
  Biceps: ['Barbell Curl', 'Dumbbell Curl', 'Hammer Curl', 'Preacher Curl'],
  Triceps: [
    'Triceps Pushdown',
    'Skull Crushers',
    'Overhead Extension',
    'Diamond Push-ups',
  ],
  Legs: [
    'Squats',
    'Leg Press',
    'Lunges',
    'Leg Extension',
    'Leg Curl',
    'Calf Raises',
  ],
  Abs: ['Crunches', 'Plank', 'Leg Raises', 'Russian Twists', 'Bicycle Crunches'],
};

const HOME_WORKOUTS = [
  'Push-ups',
  'Squats',
  'Lunges',
  'Burpees',
  'Jumping Jacks',
  'Plank',
  'Mountain Climbers',
  'Glute Bridges',
  'Wall Sit',
  'High Knees',
];

const CALISTHENICS = [
  'Pull-ups',
  'Dips',
  'Muscle-ups',
  'L-Sit',
  'Handstand',
  'Pistol Squats',
  'Front Lever',
  'Planche Progressions',
  'Diamond Push-ups',
];

const CARDIO_RUNNING = [
  'Running',
  'Walking',
  'Jogging',
  'Treadmill',
  'Skipping',
  'Cycling',
  'Stair Climbing',
  'Rowing',
  'Swimming',
];

const YOGA_POSES = [
  'Surya Namaskar',
  'Downward Dog',
  'Cobra Pose',
  "Child's Pose",
  'Warrior Pose',
  'Tree Pose',
  'Breathing Exercises',
];

const MOBILITY_DRILLS = [
  'Hip Mobility',
  'Shoulder Mobility',
  'Full Body Stretching',
  'Thoracic Spine Flow',
  'Hamstring & Calf Release',
];

const SPORTS_LIST = [
  'Cricket',
  'Football',
  'Badminton',
  'Basketball',
  'Tennis',
  'Volleyball',
  'Table Tennis',
  'Other Sports',
];

export const PRESET_EXERCISES: PresetExercise[] = [
  // Gym Training grouped by muscle
  ...Object.entries(GYM_EXERCISES_BY_GROUP).flatMap(([group, names]) =>
    names.map((name) => ({
      name,
      category: 'Gym Training' as WorkoutCategory,
      muscleGroup: group,
      trackingType: 'sets_reps_weight' as WorkoutTrackingType,
      defaultDuration: 45,
      defaultCalories: 320,
    }))
  ),
  // Home Workout
  ...HOME_WORKOUTS.map((name) => ({
    name,
    category: 'Home Workout' as WorkoutCategory,
    trackingType: 'sets_reps_weight' as WorkoutTrackingType,
    defaultDuration: 25,
    defaultCalories: 210,
  })),
  // Calisthenics
  ...CALISTHENICS.map((name) => ({
    name,
    category: 'Calisthenics' as WorkoutCategory,
    trackingType: 'sets_reps_weight' as WorkoutTrackingType,
    defaultDuration: 40,
    defaultCalories: 280,
  })),
  // Cardio & Running
  ...CARDIO_RUNNING.map((name) => ({
    name,
    category: 'Cardio & Running' as WorkoutCategory,
    trackingType: 'distance_duration' as WorkoutTrackingType,
    defaultDuration: 35,
    defaultCalories: 360,
  })),
  // Yoga
  ...YOGA_POSES.map((name) => ({
    name,
    category: 'Yoga' as WorkoutCategory,
    trackingType: 'duration' as WorkoutTrackingType,
    defaultDuration: 30,
    defaultCalories: 120,
  })),
  // Stretching & Mobility
  ...MOBILITY_DRILLS.map((name) => ({
    name,
    category: 'Stretching & Mobility' as WorkoutCategory,
    trackingType: 'duration' as WorkoutTrackingType,
    defaultDuration: 20,
    defaultCalories: 85,
  })),
  // Sports Activities
  ...SPORTS_LIST.map((name) => ({
    name,
    category: 'Sports Activities' as WorkoutCategory,
    trackingType: 'sports' as WorkoutTrackingType,
    defaultDuration: 60,
    defaultCalories: 480,
  })),
  // Cycling
  ...['Road Ride', 'Indoor Spin Bike', 'Hill Climb Intervals', 'Recovery Cruise'].map((name) => ({
    name,
    category: 'Cycling' as WorkoutCategory,
    trackingType: 'distance_duration' as WorkoutTrackingType,
    defaultDuration: 45,
    defaultCalories: 420,
  })),
  // Swimming
  ...['Freestyle Laps', 'Breaststroke Session', 'Open Water Swim', 'Kickboard Drills'].map((name) => ({
    name,
    category: 'Swimming' as WorkoutCategory,
    trackingType: 'distance_duration' as WorkoutTrackingType,
    defaultDuration: 35,
    defaultCalories: 380,
  })),
  // Dance & Aerobics
  ...['Zumba Class', 'Step Aerobics', 'Cardio Dance Flow', 'Rhythm Conditioning'].map((name) => ({
    name,
    category: 'Dance & Aerobics' as WorkoutCategory,
    trackingType: 'duration' as WorkoutTrackingType,
    defaultDuration: 40,
    defaultCalories: 340,
  })),
  // HIIT Training
  ...['Tabata Circuit', 'EMOM Conditioning', 'Sprint Intervals', 'Kettlebell HIIT'].map((name) => ({
    name,
    category: 'HIIT Training' as WorkoutCategory,
    trackingType: 'sets_reps_weight' as WorkoutTrackingType,
    defaultDuration: 25,
    defaultCalories: 350,
  })),
  // Functional Training
  ...['Kettlebell Swings', 'Farmers Carry', 'Box Jumps', 'Battle Ropes', 'Turkish Get-Up'].map((name) => ({
    name,
    category: 'Functional Training' as WorkoutCategory,
    trackingType: 'sets_reps_weight' as WorkoutTrackingType,
    defaultDuration: 35,
    defaultCalories: 310,
  })),
];

export const TRACKING_TYPE_LABELS: Record<WorkoutTrackingType, string> = {
  sets_reps_weight: 'Sets, Reps & Weight (kg)',
  distance_duration: 'Distance & Duration',
  duration: 'Session Duration',
  sports: 'Duration & Performance Notes',
};

export function normalizeWorkoutCategory(rawType: string): WorkoutCategory {
  const legacyMap: Record<string, WorkoutCategory> = {
    Strength: 'Gym Training',
    Cardio: 'Cardio & Running',
    Mobility: 'Stretching & Mobility',
    HIIT: 'HIIT Training',
    Walk: 'Cardio & Running',
    Sports: 'Sports Activities',
  };
  if (rawType in WORKOUT_CATEGORY_META) return rawType as WorkoutCategory;
  return legacyMap[rawType] || 'Gym Training';
}
