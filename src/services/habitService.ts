import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  CustomActivity,
  FinanceTransaction,
  SleepLog,
  TaskHistoryEntry,
  TaskItem,
  TaskRecurrence,
  TaskStatus,
  UserSettings,
  WaterLog,
  WorkoutItem,
  WorkoutSet,
  WorkoutTrackingType,
} from '../types/habit';

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}`;
}

export function subscribeUserData(
  uid: string,
  callbacks: {
    onSettings: (settings: UserSettings | null) => void;
    onTasks: (tasks: TaskItem[]) => void;
    onTaskHistory: (history: TaskHistoryEntry[]) => void;
    onWaterLogs: (logs: Record<string, WaterLog>) => void;
    onSleepLogs: (logs: Record<string, SleepLog>) => void;
    onWorkouts: (workouts: WorkoutItem[]) => void;
    onCustomActivities: (activities: CustomActivity[]) => void;
    onTransactions: (transactions: FinanceTransaction[]) => void;
    onError: (err: Error) => void;
  }
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const handleErr = (op: OperationType, path: string) => (error: unknown) => {
    try {
      handleFirestoreError(error, op, path);
    } catch (wrapped) {
      callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  };

  // Profile settings doc
  const settingsPath = `users/${uid}/profile/settings`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid, 'profile', 'settings'),
      (snap) => {
        if (!snap.exists()) {
          callbacks.onSettings(null);
          return;
        }
        const d = snap.data();
        callbacks.onSettings({
          displayName: String(d.displayName ?? ''),
          waterGoal: Number(d.waterGoal ?? 8),
          sleepGoalHours: Number(d.sleepGoalHours ?? 8),
          monthlyBudget: Number(d.monthlyBudget ?? 0),
          currency: (d.currency ?? 'USD') as UserSettings['currency'],
          seedLoaded: Boolean(d.seedLoaded),
        });
      },
      handleErr(OperationType.GET, settingsPath)
    )
  );

  // Tasks collection
  const tasksPath = `users/${uid}/tasks`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'tasks'), where('ownerId', '==', uid), limit(250)),
      (snap) => {
        const list: TaskItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const completed = Boolean(d.completed);
          const rawStatus = d.status as TaskStatus | undefined;
          const status: TaskStatus =
            rawStatus && ['pending', 'done', 'incomplete', 'skipped'].includes(rawStatus)
              ? rawStatus
              : completed
              ? 'done'
              : 'pending';
          const rawRecurrence = d.recurrence as TaskRecurrence | undefined;
          const updatedAtVal = d.updatedAt as { toDate?: () => Date } | string | undefined;
          const updatedAtIso =
            typeof updatedAtVal === 'object' && updatedAtVal?.toDate
              ? updatedAtVal.toDate().toISOString()
              : typeof updatedAtVal === 'string'
              ? updatedAtVal
              : undefined;

          const item: TaskItem = {
            id: docSnap.id,
            title: String(d.title ?? ''),
            description: String(d.description ?? ''),
            dateKey: String(d.dateKey ?? ''),
            completed: status === 'done',
            status,
            priority: (d.priority ?? 'medium') as TaskItem['priority'],
            category: String(d.category ?? 'Focus'),
          };
          if (rawRecurrence && ['none', 'daily', 'weekdays', 'weekly'].includes(rawRecurrence)) {
            item.recurrence = rawRecurrence;
          }
          if (updatedAtIso) item.updatedAt = updatedAtIso;
          return item;
        });
        callbacks.onTasks(list);
      },
      handleErr(OperationType.LIST, tasksPath)
    )
  );

  // Task history collection
  const taskHistoryPath = `users/${uid}/taskHistory`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'taskHistory'), where('ownerId', '==', uid), limit(200)),
      (snap) => {
        const list: TaskHistoryEntry[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const prevRaw = String(d.previousStatus ?? 'none');
          const previousStatus: TaskStatus | null =
            prevRaw === 'none' ? null : (prevRaw as TaskStatus);
          return {
            id: docSnap.id,
            taskId: String(d.taskId ?? ''),
            taskTitle: String(d.taskTitle ?? ''),
            dateKey: String(d.dateKey ?? ''),
            previousStatus,
            newStatus: (d.newStatus ?? 'pending') as TaskStatus,
            changedAt: String(d.changedAt ?? new Date().toISOString()),
          };
        });
        list.sort((a, b) => b.changedAt.localeCompare(a.changedAt));
        callbacks.onTaskHistory(list);
      },
      handleErr(OperationType.LIST, taskHistoryPath)
    )
  );

  // Water logs collection
  const waterPath = `users/${uid}/waterLogs`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'waterLogs'), where('ownerId', '==', uid), limit(180)),
      (snap) => {
        const map: Record<string, WaterLog> = {};
        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          map[docSnap.id] = {
            dateKey: String(d.dateKey ?? docSnap.id),
            glasses: Number(d.glasses ?? 0),
            goal: Number(d.goal ?? 8),
          };
        }
        callbacks.onWaterLogs(map);
      },
      handleErr(OperationType.LIST, waterPath)
    )
  );

  // Sleep logs collection
  const sleepPath = `users/${uid}/sleepLogs`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'sleepLogs'), where('ownerId', '==', uid), limit(180)),
      (snap) => {
        const map: Record<string, SleepLog> = {};
        for (const docSnap of snap.docs) {
          const d = docSnap.data();
          map[docSnap.id] = {
            dateKey: String(d.dateKey ?? docSnap.id),
            bedtime: String(d.bedtime ?? '23:00'),
            wakeTime: String(d.wakeTime ?? '07:00'),
            durationHours: Number(d.durationHours ?? 8),
            quality: Number(d.quality ?? 4),
            notes: String(d.notes ?? ''),
          };
        }
        callbacks.onSleepLogs(map);
      },
      handleErr(OperationType.LIST, sleepPath)
    )
  );

  // Workouts collection
  const workoutsPath = `users/${uid}/workouts`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'workouts'), where('ownerId', '==', uid), limit(250)),
      (snap) => {
        const list: WorkoutItem[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const sets = Array.isArray(d.sets)
            ? (d.sets as Array<{ reps?: unknown; weightKg?: unknown }>).map((s) => ({
                reps: Number(s.reps ?? 1),
                weightKg: Number(s.weightKg ?? 0),
              }))
            : undefined;
          const item: WorkoutItem = {
            id: docSnap.id,
            dateKey: String(d.dateKey ?? ''),
            workoutType: (d.workoutType ?? 'Gym Training') as WorkoutItem['workoutType'],
            exerciseName: String(d.exerciseName ?? ''),
            durationMinutes: Number(d.durationMinutes ?? 30),
            caloriesBurned: Number(d.caloriesBurned ?? 0),
            completed: Boolean(d.completed),
          };
          if (typeof d.muscleGroup === 'string' && d.muscleGroup) item.muscleGroup = d.muscleGroup;
          if (typeof d.trackingType === 'string' && d.trackingType) {
            item.trackingType = d.trackingType as WorkoutTrackingType;
          }
          if (sets && sets.length > 0) item.sets = sets;
          if (typeof d.setsCount === 'number') item.setsCount = d.setsCount;
          if (typeof d.reps === 'number') item.reps = d.reps;
          if (typeof d.weightKg === 'number') item.weightKg = d.weightKg;
          if (typeof d.distanceKm === 'number') item.distanceKm = d.distanceKm;
          if (typeof d.speedKmh === 'number') item.speedKmh = d.speedKmh;
          if (typeof d.notes === 'string' && d.notes) item.notes = d.notes;
          return item;
        });
        callbacks.onWorkouts(list);
      },
      handleErr(OperationType.LIST, workoutsPath)
    )
  );

  // Custom activities collection
  const customActivitiesPath = `users/${uid}/customActivities`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'customActivities'), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const list: CustomActivity[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          const item: CustomActivity = {
            id: docSnap.id,
            name: String(d.name ?? ''),
            category: (d.category ?? 'Gym Training') as CustomActivity['category'],
            trackingType: (d.trackingType ?? 'sets_reps_weight') as WorkoutTrackingType,
          };
          if (typeof d.muscleGroup === 'string' && d.muscleGroup) item.muscleGroup = d.muscleGroup;
          return item;
        });
        callbacks.onCustomActivities(list);
      },
      handleErr(OperationType.LIST, customActivitiesPath)
    )
  );

  // Transactions collection
  const txPath = `users/${uid}/transactions`;
  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'transactions'), where('ownerId', '==', uid), limit(300)),
      (snap) => {
        const list: FinanceTransaction[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            dateKey: String(d.dateKey ?? ''),
            type: (d.type ?? 'expense') as FinanceTransaction['type'],
            category: String(d.category ?? 'Other'),
            title: String(d.title ?? ''),
            amount: Number(d.amount ?? 0),
          };
        });
        callbacks.onTransactions(list);
      },
      handleErr(OperationType.LIST, txPath)
    )
  );

  return () => {
    for (const unsub of unsubs) unsub();
  };
}

export async function upsertSettingsRemote(
  uid: string,
  settings: UserSettings,
  existsAlready: boolean
): Promise<void> {
  const path = `users/${uid}/profile/settings`;
  const ref = doc(db, 'users', uid, 'profile', 'settings');
  try {
    if (!existsAlready) {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ownerId: uid,
          displayName: settings.displayName.slice(0, 80),
          waterGoal: settings.waterGoal,
          sleepGoalHours: settings.sleepGoalHours,
          monthlyBudget: settings.monthlyBudget,
          currency: settings.currency,
          seedLoaded: settings.seedLoaded,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return;
      }
    }
    await updateDoc(ref, {
      displayName: settings.displayName.slice(0, 80),
      waterGoal: settings.waterGoal,
      sleepGoalHours: settings.sleepGoalHours,
      monthlyBudget: settings.monthlyBudget,
      currency: settings.currency,
      seedLoaded: settings.seedLoaded,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createTaskRemote(
  uid: string,
  task: Omit<TaskItem, 'id'>
): Promise<string> {
  const taskId = makeDocId('task');
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    const status: TaskStatus = task.status ?? (task.completed ? 'done' : 'pending');
    const payload: Record<string, unknown> = {
      ownerId: uid,
      title: task.title,
      description: task.description,
      dateKey: task.dateKey,
      completed: status === 'done',
      status,
      priority: task.priority,
      category: task.category,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (task.recurrence) payload.recurrence = task.recurrence;
    await setDoc(doc(db, 'users', uid, 'tasks', taskId), payload);
    return taskId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTaskRemote(uid: string, task: TaskItem): Promise<void> {
  const path = `users/${uid}/tasks/${task.id}`;
  try {
    const status: TaskStatus = task.status ?? (task.completed ? 'done' : 'pending');
    await updateDoc(doc(db, 'users', uid, 'tasks', task.id), {
      title: task.title,
      description: task.description,
      dateKey: task.dateKey,
      completed: status === 'done',
      status,
      recurrence: task.recurrence ?? 'none',
      priority: task.priority,
      category: task.category,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleTaskRemote(
  uid: string,
  taskId: string,
  completed: boolean
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      completed,
      status: completed ? 'done' : 'pending',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function setTaskStatusRemote(
  uid: string,
  taskId: string,
  status: TaskStatus
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
      completed: status === 'done',
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createTaskHistoryRemote(
  uid: string,
  entry: Omit<TaskHistoryEntry, 'id'>
): Promise<string> {
  const entryId = makeDocId('th');
  const path = `users/${uid}/taskHistory/${entryId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'taskHistory', entryId), {
      ownerId: uid,
      taskId: entry.taskId,
      taskTitle: entry.taskTitle.slice(0, 120),
      dateKey: entry.dateKey,
      previousStatus: entry.previousStatus ?? 'none',
      newStatus: entry.newStatus,
      changedAt: entry.changedAt,
      createdAt: serverTimestamp(),
    });
    return entryId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTaskHistoryRemote(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/taskHistory/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'taskHistory', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteTaskRemote(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function setWaterLogRemote(
  uid: string,
  log: WaterLog,
  existsAlready: boolean
): Promise<void> {
  const path = `users/${uid}/waterLogs/${log.dateKey}`;
  const ref = doc(db, 'users', uid, 'waterLogs', log.dateKey);
  try {
    if (existsAlready) {
      await updateDoc(ref, {
        glasses: log.glasses,
        goal: log.goal,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        dateKey: log.dateKey,
        glasses: log.glasses,
        goal: log.goal,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function setSleepLogRemote(
  uid: string,
  log: SleepLog,
  existsAlready: boolean
): Promise<void> {
  const path = `users/${uid}/sleepLogs/${log.dateKey}`;
  const ref = doc(db, 'users', uid, 'sleepLogs', log.dateKey);
  try {
    if (existsAlready) {
      await updateDoc(ref, {
        bedtime: log.bedtime,
        wakeTime: log.wakeTime,
        durationHours: log.durationHours,
        quality: log.quality,
        notes: log.notes,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        dateKey: log.dateKey,
        bedtime: log.bedtime,
        wakeTime: log.wakeTime,
        durationHours: log.durationHours,
        quality: log.quality,
        notes: log.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function buildWorkoutOptionalPayload(
  workout: Omit<WorkoutItem, 'id'>,
  forUpdate: boolean
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  const setOrDelete = (key: string, val: unknown) => {
    if (val !== undefined && val !== null && val !== '') {
      payload[key] = val;
    } else if (forUpdate) {
      payload[key] = deleteField();
    }
  };

  setOrDelete('muscleGroup', workout.muscleGroup);
  setOrDelete('trackingType', workout.trackingType);
  if (Array.isArray(workout.sets) && workout.sets.length > 0) {
    const cleanSets: WorkoutSet[] = workout.sets.map((s) => ({
      reps: Number(s.reps),
      weightKg: Number(s.weightKg),
    }));
    payload.sets = cleanSets;
  } else if (forUpdate) {
    payload.sets = deleteField();
  }
  setOrDelete('setsCount', workout.setsCount);
  setOrDelete('reps', workout.reps);
  setOrDelete('weightKg', workout.weightKg);
  setOrDelete('distanceKm', workout.distanceKm);
  setOrDelete('speedKmh', workout.speedKmh);
  setOrDelete('notes', workout.notes);

  return payload;
}

export async function createWorkoutRemote(
  uid: string,
  workout: Omit<WorkoutItem, 'id'>
): Promise<string> {
  const workoutId = makeDocId('wo');
  const path = `users/${uid}/workouts/${workoutId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'workouts', workoutId), {
      ownerId: uid,
      dateKey: workout.dateKey,
      workoutType: workout.workoutType,
      exerciseName: workout.exerciseName,
      durationMinutes: workout.durationMinutes,
      caloriesBurned: workout.caloriesBurned,
      completed: workout.completed,
      ...buildWorkoutOptionalPayload(workout, false),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return workoutId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWorkoutRemote(
  uid: string,
  workout: WorkoutItem
): Promise<void> {
  const path = `users/${uid}/workouts/${workout.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'workouts', workout.id), {
      dateKey: workout.dateKey,
      workoutType: workout.workoutType,
      exerciseName: workout.exerciseName,
      durationMinutes: workout.durationMinutes,
      caloriesBurned: workout.caloriesBurned,
      completed: workout.completed,
      ...buildWorkoutOptionalPayload(workout, true),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleWorkoutRemote(
  uid: string,
  workoutId: string,
  completed: boolean
): Promise<void> {
  const path = `users/${uid}/workouts/${workoutId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'workouts', workoutId), {
      completed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWorkoutRemote(uid: string, workoutId: string): Promise<void> {
  const path = `users/${uid}/workouts/${workoutId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workouts', workoutId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createCustomActivityRemote(
  uid: string,
  activity: Omit<CustomActivity, 'id'>
): Promise<string> {
  const activityId = makeDocId('ca');
  const path = `users/${uid}/customActivities/${activityId}`;
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      name: activity.name,
      category: activity.category,
      trackingType: activity.trackingType,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (activity.muscleGroup) {
      payload.muscleGroup = activity.muscleGroup;
    }
    await setDoc(doc(db, 'users', uid, 'customActivities', activityId), payload);
    return activityId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCustomActivityRemote(
  uid: string,
  activity: CustomActivity
): Promise<void> {
  const path = `users/${uid}/customActivities/${activity.id}`;
  try {
    const payload: Record<string, unknown> = {
      name: activity.name,
      category: activity.category,
      trackingType: activity.trackingType,
      muscleGroup: activity.muscleGroup ? activity.muscleGroup : deleteField(),
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'users', uid, 'customActivities', activity.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomActivityRemote(uid: string, activityId: string): Promise<void> {
  const path = `users/${uid}/customActivities/${activityId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'customActivities', activityId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createTransactionRemote(
  uid: string,
  tx: Omit<FinanceTransaction, 'id'>
): Promise<string> {
  const txId = makeDocId('tx');
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'transactions', txId), {
      ownerId: uid,
      dateKey: tx.dateKey,
      type: tx.type,
      category: tx.category,
      title: tx.title,
      amount: tx.amount,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return txId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTransactionRemote(uid: string, txId: string): Promise<void> {
  const path = `users/${uid}/transactions/${txId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'transactions', txId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
