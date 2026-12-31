import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import {
  CustomActivity,
  DEFAULT_SETTINGS,
  FinanceTransaction,
  HabitStoreData,
  Priority,
  SleepLog,
  TaskHistoryEntry,
  TaskItem,
  TaskRecurrence,
  TaskStatus,
  TransactionType,
  UserSettings,
  WaterLog,
  WorkoutItem,
} from '../types/habit';
import { toDateKey } from '../utils/dateUtils';
import { getNextRecurrenceDate, normalizeTaskStatus } from '../utils/taskUtils';

const LOCAL_STORAGE_KEY = 'habit_tracker_luxury_v1';

function createEmptyStore(): HabitStoreData {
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

function loadLocalStore(): HabitStoreData {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createEmptyStore();
    const parsed = JSON.parse(raw) as HabitStoreData;
    if (!parsed || !parsed.settings || !Array.isArray(parsed.tasks)) {
      return createEmptyStore();
    }
    return {
      ...createEmptyStore(),
      ...parsed,
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      tasks: parsed.tasks.map((t) => {
        const status = normalizeTaskStatus(t);
        return { ...t, status, completed: status === 'done' };
      }),
      taskHistory: Array.isArray(parsed.taskHistory) ? parsed.taskHistory : [],
      waterLogs: parsed.waterLogs && typeof parsed.waterLogs === 'object' ? parsed.waterLogs : {},
      sleepLogs: parsed.sleepLogs && typeof parsed.sleepLogs === 'object' ? parsed.sleepLogs : {},
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      customActivities: Array.isArray(parsed.customActivities) ? parsed.customActivities : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
    };
  } catch {
    return createEmptyStore();
  }
}

function saveLocalStore(data: HabitStoreData) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

interface HabitContextValue {
  syncError: string | null;
  data: HabitStoreData;
  todayKey: string;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  dismissError: () => void;
  updateSettings: (partial: Partial<UserSettings>) => Promise<void>;
  addTask: (input: {
    title: string;
    description: string;
    dateKey: string;
    priority: Priority;
    category: string;
    status?: TaskStatus;
    recurrence?: TaskRecurrence;
  }) => Promise<void>;
  updateTask: (task: TaskItem) => Promise<void>;
  toggleTask: (taskId: string) => Promise<void>;
  setTaskStatus: (taskId: string, nextStatus: TaskStatus) => Promise<void>;
  duplicateTask: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  deleteTaskHistoryEntry: (entryId: string) => Promise<void>;
  adjustWater: (dateKey: string, delta: number) => Promise<void>;
  setWaterGoal: (goal: number) => Promise<void>;
  saveSleepLog: (log: SleepLog) => Promise<void>;
  addWorkout: (input: Omit<WorkoutItem, 'id'>) => Promise<void>;
  updateWorkout: (workout: WorkoutItem) => Promise<void>;
  toggleWorkout: (workoutId: string) => Promise<void>;
  deleteWorkout: (workoutId: string) => Promise<void>;
  addCustomActivity: (input: Omit<CustomActivity, 'id'>) => Promise<void>;
  updateCustomActivity: (activity: CustomActivity) => Promise<void>;
  deleteCustomActivity: (activityId: string) => Promise<void>;
  addTransaction: (input: {
    dateKey: string;
    type: TransactionType;
    category: string;
    title: string;
    amount: number;
  }) => Promise<void>;
  deleteTransaction: (txId: string) => Promise<void>;
  clearLocalData: () => void;
}

const HabitContext = createContext<HabitContextValue | null>(null);

export function HabitProvider({ children }: { children: React.ReactNode }) {
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [data, setData] = useState<HabitStoreData>(() => loadLocalStore());

  useEffect(() => {
    saveLocalStore(data);
  }, [data]);

  const updateSettings = useCallback(async (partial: Partial<UserSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  }, []);

  const addTask = useCallback(
    async (input: {
      title: string;
      description: string;
      dateKey: string;
      priority: Priority;
      category: string;
      status?: TaskStatus;
      recurrence?: TaskRecurrence;
    }) => {
      const status: TaskStatus = input.status ?? 'pending';
      const nowIso = new Date().toISOString();
      const newTask: TaskItem = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: input.title,
        description: input.description,
        dateKey: input.dateKey,
        priority: input.priority,
        category: input.category,
        status,
        completed: status === 'done',
        recurrence: input.recurrence ?? 'none',
        updatedAt: nowIso,
      };
      const historyEntry: TaskHistoryEntry = {
        id: `th-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        taskId: newTask.id,
        taskTitle: newTask.title,
        dateKey: newTask.dateKey,
        previousStatus: null,
        newStatus: status,
        changedAt: nowIso,
      };
      setData((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
        taskHistory: [historyEntry, ...(prev.taskHistory || [])].slice(0, 200),
      }));
    },
    []
  );

  const updateTask = useCallback(async (task: TaskItem) => {
    const nowIso = new Date().toISOString();
    setData((prev) => {
      const prevTask = prev.tasks.find((t) => t.id === task.id);
      const prevStatus = prevTask ? normalizeTaskStatus(prevTask) : null;
      const nextStatus = normalizeTaskStatus(task);
      const updated: TaskItem = {
        ...task,
        status: nextStatus,
        completed: nextStatus === 'done',
        recurrence: task.recurrence ?? 'none',
        updatedAt: nowIso,
      };
      const nextHistory =
        prevStatus !== null && prevStatus !== nextStatus
          ? [
              {
                id: `th-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                taskId: updated.id,
                taskTitle: updated.title,
                dateKey: updated.dateKey,
                previousStatus: prevStatus,
                newStatus: nextStatus,
                changedAt: nowIso,
              },
              ...(prev.taskHistory || []),
            ].slice(0, 200)
          : prev.taskHistory || [];
      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)),
        taskHistory: nextHistory,
      };
    });
  }, []);

  const setTaskStatus = useCallback(async (taskId: string, nextStatus: TaskStatus) => {
    const nowIso = new Date().toISOString();
    setData((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target) return prev;
      const previousStatus = normalizeTaskStatus(target);
      if (previousStatus === nextStatus) return prev;

      const nextRecurrence = target.recurrence ?? 'none';
      const nextDateKey =
        nextStatus === 'done' && nextRecurrence !== 'none'
          ? getNextRecurrenceDate(target.dateKey, nextRecurrence)
          : null;
      const shouldSpawnRecurring =
        nextDateKey !== null &&
        !prev.tasks.some((t) => t.dateKey === nextDateKey && t.title === target.title);

      const historyEntry: TaskHistoryEntry = {
        id: `th-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        taskId: target.id,
        taskTitle: target.title,
        dateKey: target.dateKey,
        previousStatus,
        newStatus: nextStatus,
        changedAt: nowIso,
      };

      const nextTasks = prev.tasks.map((t) =>
        t.id === taskId
          ? { ...t, status: nextStatus, completed: nextStatus === 'done', updatedAt: nowIso }
          : t
      );
      if (shouldSpawnRecurring && nextDateKey) {
        nextTasks.unshift({
          id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: target.title,
          description: target.description,
          dateKey: nextDateKey,
          priority: target.priority,
          category: target.category,
          status: 'pending',
          completed: false,
          recurrence: nextRecurrence,
          updatedAt: nowIso,
        });
      }

      return {
        ...prev,
        tasks: nextTasks,
        taskHistory: [historyEntry, ...(prev.taskHistory || [])].slice(0, 200),
      };
    });
  }, []);

  const toggleTask = useCallback(
    async (taskId: string) => {
      const target = data.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const current = normalizeTaskStatus(target);
      await setTaskStatus(taskId, current === 'done' ? 'pending' : 'done');
    },
    [data.tasks, setTaskStatus]
  );

  const duplicateTask = useCallback(
    async (taskId: string) => {
      const target = data.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const suffix = ' (Copy)';
      const maxBase = 120 - suffix.length;
      const title = target.title.endsWith(suffix)
        ? target.title.slice(0, 120)
        : `${target.title.slice(0, maxBase)}${suffix}`;
      await addTask({
        title,
        description: target.description,
        dateKey: target.dateKey,
        priority: target.priority,
        category: target.category,
        status: 'pending',
        recurrence: target.recurrence ?? 'none',
      });
    },
    [data.tasks, addTask]
  );

  const deleteTask = useCallback(async (taskId: string) => {
    setData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }, []);

  const deleteTaskHistoryEntry = useCallback(async (entryId: string) => {
    setData((prev) => ({
      ...prev,
      taskHistory: (prev.taskHistory || []).filter((h) => h.id !== entryId),
    }));
  }, []);

  const adjustWater = useCallback(async (dateKey: string, delta: number) => {
    setData((prev) => {
      const existing = prev.waterLogs[dateKey];
      const currentGlasses = existing ? existing.glasses : 0;
      const goal = existing?.goal ?? prev.settings.waterGoal;
      const nextGlasses = Math.max(0, Math.min(40, currentGlasses + delta));
      const nextLog: WaterLog = { dateKey, glasses: nextGlasses, goal };
      return {
        ...prev,
        waterLogs: { ...prev.waterLogs, [dateKey]: nextLog },
      };
    });
  }, []);

  const setWaterGoal = useCallback(
    async (goal: number) => {
      const clamped = Math.max(1, Math.min(30, Math.round(goal)));
      setData((prev) => {
        const existing = prev.waterLogs[selectedDateKey];
        const waterLogs = existing
          ? { ...prev.waterLogs, [selectedDateKey]: { ...existing, goal: clamped } }
          : prev.waterLogs;
        return {
          ...prev,
          settings: { ...prev.settings, waterGoal: clamped },
          waterLogs,
        };
      });
    },
    [selectedDateKey]
  );

  const saveSleepLog = useCallback(async (log: SleepLog) => {
    setData((prev) => ({
      ...prev,
      sleepLogs: { ...prev.sleepLogs, [log.dateKey]: log },
    }));
  }, []);

  const addWorkout = useCallback(async (input: Omit<WorkoutItem, 'id'>) => {
    const newWorkout: WorkoutItem = {
      id: `wo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...input,
    };
    setData((prev) => ({ ...prev, workouts: [newWorkout, ...prev.workouts] }));
  }, []);

  const updateWorkout = useCallback(async (workout: WorkoutItem) => {
    setData((prev) => ({
      ...prev,
      workouts: prev.workouts.map((w) => (w.id === workout.id ? workout : w)),
    }));
  }, []);

  const toggleWorkout = useCallback(async (workoutId: string) => {
    setData((prev) => ({
      ...prev,
      workouts: prev.workouts.map((w) =>
        w.id === workoutId ? { ...w, completed: !w.completed } : w
      ),
    }));
  }, []);

  const deleteWorkout = useCallback(async (workoutId: string) => {
    setData((prev) => ({
      ...prev,
      workouts: prev.workouts.filter((w) => w.id !== workoutId),
    }));
  }, []);

  const addCustomActivity = useCallback(async (input: Omit<CustomActivity, 'id'>) => {
    const next: CustomActivity = {
      id: `ca-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      ...input,
    };
    setData((prev) => ({
      ...prev,
      customActivities: [next, ...(prev.customActivities || [])],
    }));
  }, []);

  const updateCustomActivity = useCallback(async (activity: CustomActivity) => {
    setData((prev) => ({
      ...prev,
      customActivities: (prev.customActivities || []).map((a) =>
        a.id === activity.id ? activity : a
      ),
    }));
  }, []);

  const deleteCustomActivity = useCallback(async (activityId: string) => {
    setData((prev) => ({
      ...prev,
      customActivities: (prev.customActivities || []).filter((a) => a.id !== activityId),
    }));
  }, []);

  const addTransaction = useCallback(
    async (input: {
      dateKey: string;
      type: TransactionType;
      category: string;
      title: string;
      amount: number;
    }) => {
      const newTx: FinanceTransaction = {
        id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...input,
      };
      setData((prev) => ({ ...prev, transactions: [newTx, ...prev.transactions] }));
    },
    []
  );

  const deleteTransaction = useCallback(async (txId: string) => {
    setData((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== txId),
    }));
  }, []);

  const clearLocalData = useCallback(() => {
    const empty = createEmptyStore();
    setData(empty);
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value: HabitContextValue = {
    syncError,
    data,
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    dismissError: () => setSyncError(null),
    updateSettings,
    addTask,
    updateTask,
    toggleTask,
    setTaskStatus,
    duplicateTask,
    deleteTask,
    deleteTaskHistoryEntry,
    adjustWater,
    setWaterGoal,
    saveSleepLog,
    addWorkout,
    updateWorkout,
    toggleWorkout,
    deleteWorkout,
    addCustomActivity,
    updateCustomActivity,
    deleteCustomActivity,
    addTransaction,
    deleteTransaction,
    clearLocalData,
  };

  return <HabitContext.Provider value={value}>{children}</HabitContext.Provider>;
}

export function useHabitStore() {
  const ctx = useContext(HabitContext);
  if (!ctx) {
    throw new Error('useHabitStore must be used inside HabitProvider');
  }
  return ctx;
}
