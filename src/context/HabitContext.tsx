import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from '../lib/firebase';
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
import {
  createCustomActivityRemote,
  createTaskHistoryRemote,
  createTaskRemote,
  createTransactionRemote,
  createWorkoutRemote,
  deleteCustomActivityRemote,
  deleteTaskHistoryRemote,
  deleteTaskRemote,
  deleteTransactionRemote,
  deleteWorkoutRemote,
  setSleepLogRemote,
  setTaskStatusRemote,
  setWaterLogRemote,
  subscribeUserData,
  toggleTaskRemote,
  toggleWorkoutRemote,
  updateCustomActivityRemote,
  updateTaskRemote,
  updateWorkoutRemote,
  upsertSettingsRemote,
} from '../services/habitService';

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
  user: User | null;
  authReady: boolean;
  syncError: string | null;
  isSyncing: boolean;
  hasRemoteSettings: boolean;
  data: HabitStoreData;
  todayKey: string;
  selectedDateKey: string;
  setSelectedDateKey: (dateKey: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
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
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);

  // Preview state when signed out
  const [localData, setLocalData] = useState<HabitStoreData>(() => loadLocalStore());

  // Remote Firestore state when signed in
  const [remoteSettings, setRemoteSettings] = useState<UserSettings | null>(null);
  const [remoteTasks, setRemoteTasks] = useState<TaskItem[]>([]);
  const [remoteTaskHistory, setRemoteTaskHistory] = useState<TaskHistoryEntry[]>([]);
  const [remoteWater, setRemoteWater] = useState<Record<string, WaterLog>>({});
  const [remoteSleep, setRemoteSleep] = useState<Record<string, SleepLog>>({});
  const [remoteWorkouts, setRemoteWorkouts] = useState<WorkoutItem[]>([]);
  const [remoteCustomActivities, setRemoteCustomActivities] = useState<CustomActivity[]>([]);
  const [remoteTx, setRemoteTx] = useState<FinanceTransaction[]>([]);

  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setSyncError(null);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    setIsSyncing(true);
    let settled = false;
    const markSettled = () => {
      if (!settled) {
        settled = true;
        setIsSyncing(false);
      }
    };
    const timer = window.setTimeout(markSettled, 2000);
    const unsub = subscribeUserData(user.uid, {
      onSettings: (s) => {
        setRemoteSettings(s);
        markSettled();
      },
      onTasks: setRemoteTasks,
      onTaskHistory: setRemoteTaskHistory,
      onWaterLogs: setRemoteWater,
      onSleepLogs: setRemoteSleep,
      onWorkouts: setRemoteWorkouts,
      onCustomActivities: setRemoteCustomActivities,
      onTransactions: setRemoteTx,
      onError: (err) => {
        markSettled();
        try {
          const parsed = JSON.parse(err.message);
          setSyncError(parsed.error || 'Unable to sync with Cloud Firestore.');
        } catch {
          setSyncError(err.message);
        }
      },
    });
    return () => {
      window.clearTimeout(timer);
      unsub();
    };
  }, [authReady, user]);

  useEffect(() => {
    if (!user) {
      saveLocalStore(localData);
    }
  }, [localData, user]);

  const data: HabitStoreData = useMemo(() => {
    if (!user) return localData;
    return {
      settings: remoteSettings ?? {
        ...DEFAULT_SETTINGS,
        displayName: user.displayName || '',
      },
      tasks: remoteTasks,
      taskHistory: remoteTaskHistory,
      waterLogs: remoteWater,
      sleepLogs: remoteSleep,
      workouts: remoteWorkouts,
      customActivities: remoteCustomActivities,
      transactions: remoteTx,
    };
  }, [user, localData, remoteSettings, remoteTasks, remoteTaskHistory, remoteWater, remoteSleep, remoteWorkouts, remoteCustomActivities, remoteTx]);

  const handleActionError = useCallback((err: unknown) => {
    const raw = err instanceof Error ? err.message : String(err);
    try {
      const parsed = JSON.parse(raw);
      setSyncError(parsed.error || raw);
    } catch {
      setSyncError(raw);
    }
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (!message.includes('popup-closed-by-user')) {
        setSyncError('Sign-in could not be completed. Please try again.');
      }
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setSyncError(null);
    setRemoteSettings(null);
    setRemoteTasks([]);
    setRemoteTaskHistory([]);
    setRemoteWater({});
    setRemoteSleep({});
    setRemoteWorkouts([]);
    setRemoteCustomActivities([]);
    setRemoteTx([]);
    await signOut(auth);
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<UserSettings>) => {
      const next: UserSettings = { ...data.settings, ...partial };
      if (!user) {
        setLocalData((prev) => ({ ...prev, settings: next }));
        return;
      }
      try {
        await upsertSettingsRemote(user.uid, next, remoteSettings !== null);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, data.settings, remoteSettings, handleActionError]
  );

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
      const payload: Omit<TaskItem, 'id'> = {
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
      if (!user) {
        const newTask: TaskItem = {
          id: `local-task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...payload,
        };
        const historyEntry: TaskHistoryEntry = {
          id: `local-th-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          taskId: newTask.id,
          taskTitle: newTask.title,
          dateKey: newTask.dateKey,
          previousStatus: null,
          newStatus: status,
          changedAt: nowIso,
        };
        setLocalData((prev) => ({
          ...prev,
          tasks: [newTask, ...prev.tasks],
          taskHistory: [historyEntry, ...(prev.taskHistory || [])].slice(0, 200),
        }));
        return;
      }
      try {
        const taskId = await createTaskRemote(user.uid, payload);
        await createTaskHistoryRemote(user.uid, {
          taskId,
          taskTitle: payload.title,
          dateKey: payload.dateKey,
          previousStatus: null,
          newStatus: status,
          changedAt: nowIso,
        });
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const updateTask = useCallback(
    async (task: TaskItem) => {
      const prevTask = data.tasks.find((t) => t.id === task.id);
      const prevStatus = prevTask ? normalizeTaskStatus(prevTask) : null;
      const nextStatus = normalizeTaskStatus(task);
      const nowIso = new Date().toISOString();
      const updated: TaskItem = {
        ...task,
        status: nextStatus,
        completed: nextStatus === 'done',
        recurrence: task.recurrence ?? 'none',
        updatedAt: nowIso,
      };
      if (!user) {
        setLocalData((prev) => {
          const nextHistory =
            prevStatus !== null && prevStatus !== nextStatus
              ? [
                  {
                    id: `local-th-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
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
        return;
      }
      try {
        await updateTaskRemote(user.uid, updated);
        if (prevStatus !== null && prevStatus !== nextStatus) {
          await createTaskHistoryRemote(user.uid, {
            taskId: updated.id,
            taskTitle: updated.title,
            dateKey: updated.dateKey,
            previousStatus: prevStatus,
            newStatus: nextStatus,
            changedAt: nowIso,
          });
        }
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, data.tasks, handleActionError]
  );

  const setTaskStatus = useCallback(
    async (taskId: string, nextStatus: TaskStatus) => {
      const target = data.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const previousStatus = normalizeTaskStatus(target);
      if (previousStatus === nextStatus) return;

      const nowIso = new Date().toISOString();
      const nextRecurrence = target.recurrence ?? 'none';
      const nextDateKey =
        nextStatus === 'done' && nextRecurrence !== 'none'
          ? getNextRecurrenceDate(target.dateKey, nextRecurrence)
          : null;
      const shouldSpawnRecurring =
        nextDateKey !== null &&
        !data.tasks.some((t) => t.dateKey === nextDateKey && t.title === target.title);

      if (!user) {
        const historyEntry: TaskHistoryEntry = {
          id: `local-th-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          taskId: target.id,
          taskTitle: target.title,
          dateKey: target.dateKey,
          previousStatus,
          newStatus: nextStatus,
          changedAt: nowIso,
        };
        setLocalData((prev) => {
          const nextTasks = prev.tasks.map((t) =>
            t.id === taskId
              ? { ...t, status: nextStatus, completed: nextStatus === 'done', updatedAt: nowIso }
              : t
          );
          if (shouldSpawnRecurring && nextDateKey) {
            nextTasks.unshift({
              id: `local-task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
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
        return;
      }

      try {
        await setTaskStatusRemote(user.uid, taskId, nextStatus);
        await createTaskHistoryRemote(user.uid, {
          taskId: target.id,
          taskTitle: target.title,
          dateKey: target.dateKey,
          previousStatus,
          newStatus: nextStatus,
          changedAt: nowIso,
        });
        if (shouldSpawnRecurring && nextDateKey) {
          await createTaskRemote(user.uid, {
            title: target.title,
            description: target.description,
            dateKey: nextDateKey,
            priority: target.priority,
            category: target.category,
            status: 'pending',
            completed: false,
            recurrence: nextRecurrence,
          });
        }
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, data.tasks, handleActionError]
  );

  const toggleTask = useCallback(
    async (taskId: string) => {
      const target = data.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const current = normalizeTaskStatus(target);
      await setTaskStatus(taskId, current === 'done' ? 'pending' : 'done');
    },
    [data.tasks, setTaskStatus]
  );
  void toggleTaskRemote;

  const duplicateTask = useCallback(
    async (taskId: string) => {
      const target = data.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const suffix = ' (Copy)';
      const maxBase = 120 - suffix.length;
      const title =
        target.title.endsWith(suffix)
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

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!user) {
        setLocalData((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
        return;
      }
      try {
        await deleteTaskRemote(user.uid, taskId);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const deleteTaskHistoryEntry = useCallback(
    async (entryId: string) => {
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          taskHistory: (prev.taskHistory || []).filter((h) => h.id !== entryId),
        }));
        return;
      }
      try {
        await deleteTaskHistoryRemote(user.uid, entryId);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const adjustWater = useCallback(
    async (dateKey: string, delta: number) => {
      const existing = data.waterLogs[dateKey];
      const currentGlasses = existing ? existing.glasses : 0;
      const goal = existing?.goal ?? data.settings.waterGoal;
      const nextGlasses = Math.max(0, Math.min(40, currentGlasses + delta));
      const nextLog: WaterLog = { dateKey, glasses: nextGlasses, goal };
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          waterLogs: { ...prev.waterLogs, [dateKey]: nextLog },
        }));
        return;
      }
      try {
        await setWaterLogRemote(user.uid, nextLog, Boolean(existing));
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, data.waterLogs, data.settings.waterGoal, handleActionError]
  );

  const setWaterGoal = useCallback(
    async (goal: number) => {
      const clamped = Math.max(1, Math.min(30, Math.round(goal)));
      await updateSettings({ waterGoal: clamped });
      const existing = data.waterLogs[selectedDateKey];
      if (existing) {
        const nextLog = { ...existing, goal: clamped };
        if (!user) {
          setLocalData((prev) => ({
            ...prev,
            waterLogs: { ...prev.waterLogs, [selectedDateKey]: nextLog },
          }));
        } else {
          try {
            await setWaterLogRemote(user.uid, nextLog, true);
          } catch (err) {
            handleActionError(err);
          }
        }
      }
    },
    [updateSettings, data.waterLogs, selectedDateKey, user, handleActionError]
  );

  const saveSleepLog = useCallback(
    async (log: SleepLog) => {
      const exists = Boolean(data.sleepLogs[log.dateKey]);
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          sleepLogs: { ...prev.sleepLogs, [log.dateKey]: log },
        }));
        return;
      }
      try {
        await setSleepLogRemote(user.uid, log, exists);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, data.sleepLogs, handleActionError]
  );

  const addWorkout = useCallback(
    async (input: Omit<WorkoutItem, 'id'>) => {
      if (!user) {
        const newWorkout: WorkoutItem = {
          id: `local-wo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...input,
        };
        setLocalData((prev) => ({ ...prev, workouts: [newWorkout, ...prev.workouts] }));
        return;
      }
      try {
        await createWorkoutRemote(user.uid, input);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const updateWorkout = useCallback(
    async (workout: WorkoutItem) => {
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          workouts: prev.workouts.map((w) => (w.id === workout.id ? workout : w)),
        }));
        return;
      }
      try {
        await updateWorkoutRemote(user.uid, workout);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const toggleWorkout = useCallback(
    async (workoutId: string) => {
      const target = data.workouts.find((w) => w.id === workoutId);
      if (!target) return;
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          workouts: prev.workouts.map((w) =>
            w.id === workoutId ? { ...w, completed: !w.completed } : w
          ),
        }));
        return;
      }
      try {
        await toggleWorkoutRemote(user.uid, workoutId, !target.completed);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, data.workouts, handleActionError]
  );

  const deleteWorkout = useCallback(
    async (workoutId: string) => {
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          workouts: prev.workouts.filter((w) => w.id !== workoutId),
        }));
        return;
      }
      try {
        await deleteWorkoutRemote(user.uid, workoutId);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const addCustomActivity = useCallback(
    async (input: Omit<CustomActivity, 'id'>) => {
      if (!user) {
        const next: CustomActivity = {
          id: `local-ca-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...input,
        };
        setLocalData((prev) => ({
          ...prev,
          customActivities: [next, ...(prev.customActivities || [])],
        }));
        return;
      }
      try {
        await createCustomActivityRemote(user.uid, input);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const updateCustomActivity = useCallback(
    async (activity: CustomActivity) => {
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          customActivities: (prev.customActivities || []).map((a) =>
            a.id === activity.id ? activity : a
          ),
        }));
        return;
      }
      try {
        await updateCustomActivityRemote(user.uid, activity);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const deleteCustomActivity = useCallback(
    async (activityId: string) => {
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          customActivities: (prev.customActivities || []).filter((a) => a.id !== activityId),
        }));
        return;
      }
      try {
        await deleteCustomActivityRemote(user.uid, activityId);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const addTransaction = useCallback(
    async (input: {
      dateKey: string;
      type: TransactionType;
      category: string;
      title: string;
      amount: number;
    }) => {
      if (!user) {
        const newTx: FinanceTransaction = {
          id: `local-tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ...input,
        };
        setLocalData((prev) => ({ ...prev, transactions: [newTx, ...prev.transactions] }));
        return;
      }
      try {
        await createTransactionRemote(user.uid, input);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const deleteTransaction = useCallback(
    async (txId: string) => {
      if (!user) {
        setLocalData((prev) => ({
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== txId),
        }));
        return;
      }
      try {
        await deleteTransactionRemote(user.uid, txId);
      } catch (err) {
        handleActionError(err);
      }
    },
    [user, handleActionError]
  );

  const clearLocalData = useCallback(() => {
    const empty = createEmptyStore();
    setLocalData(empty);
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value: HabitContextValue = {
    user,
    authReady,
    syncError,
    isSyncing,
    hasRemoteSettings: remoteSettings !== null,
    data,
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    signInWithGoogle,
    signOutUser,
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
