import {
  Priority,
  SCHEMA_LIMITS,
  TASK_RECURRENCES,
  TASK_STATUSES,
  TaskItem,
  TaskRecurrence,
  TaskStatus,
} from '../types/habit';
import { parseDateKey, shiftDateKey, toDateKey } from './dateUtils';
import { ValidationResult } from './metrics';

export const TASK_STATUS_META: Record<
  TaskStatus,
  {
    label: string;
    actionLabel: string;
    shortLabel: string;
  }
> = {
  done: { label: 'Done', actionLabel: 'Mark as Done', shortLabel: 'Done' },
  incomplete: { label: 'Incomplete', actionLabel: 'Mark as Incomplete', shortLabel: 'Incomplete' },
  skipped: { label: 'Skipped', actionLabel: 'Skip Task', shortLabel: 'Skipped' },
  pending: { label: 'Pending', actionLabel: 'Mark as Pending', shortLabel: 'Pending' },
};

export const TASK_RECURRENCE_LABELS: Record<TaskRecurrence, string> = {
  none: 'Does not repeat',
  daily: 'Daily',
  weekdays: 'Weekdays (Mon–Fri)',
  weekly: 'Weekly',
};

export function normalizeTaskStatus(task: Pick<TaskItem, 'status' | 'completed'>): TaskStatus {
  if (task.status && TASK_STATUSES.includes(task.status)) {
    return task.status;
  }
  return task.completed ? 'done' : 'pending';
}

export function isTaskOverdue(task: Pick<TaskItem, 'dateKey' | 'status' | 'completed'>, todayKey: string): boolean {
  if (!task.dateKey || task.dateKey >= todayKey) return false;
  const status = normalizeTaskStatus(task);
  return status === 'pending' || status === 'incomplete';
}

export function getNextRecurrenceDate(dateKey: string, recurrence: TaskRecurrence): string | null {
  if (recurrence === 'none') return null;
  if (recurrence === 'daily') return shiftDateKey(dateKey, 1);
  if (recurrence === 'weekly') return shiftDateKey(dateKey, 7);
  if (recurrence === 'weekdays') {
    const dt = parseDateKey(dateKey);
    const day = dt.getDay(); // 0=Sun, 5=Fri, 6=Sat
    if (day === 5) return shiftDateKey(dateKey, 3); // Fri -> Mon
    if (day === 6) return shiftDateKey(dateKey, 2); // Sat -> Mon
    return shiftDateKey(dateKey, 1);
  }
  return null;
}

export interface TaskStatusBreakdown {
  total: number;
  done: number;
  incomplete: number;
  skipped: number;
  pending: number;
  remaining: number;
  percent: number;
  dayTasks: TaskItem[];
}

/**
 * Computes daily task status counts and completion percentage.
 * Per spec: completion % = completed (done) / total scheduled tasks.
 * Skipped tasks are NOT counted as completed.
 */
export function calculateTaskStatusBreakdown(tasks: TaskItem[], dateKey: string): TaskStatusBreakdown {
  const dayTasks = tasks.filter((t) => t.dateKey === dateKey);
  let done = 0;
  let incomplete = 0;
  let skipped = 0;
  let pending = 0;

  for (const t of dayTasks) {
    const s = normalizeTaskStatus(t);
    if (s === 'done') done += 1;
    else if (s === 'incomplete') incomplete += 1;
    else if (s === 'skipped') skipped += 1;
    else pending += 1;
  }

  const total = dayTasks.length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return {
    total,
    done,
    incomplete,
    skipped,
    pending,
    remaining: pending + incomplete,
    percent,
    dayTasks,
  };
}

export function getOverdueTasks(tasks: TaskItem[], todayKey: string): TaskItem[] {
  return tasks
    .filter((t) => isTaskOverdue(t, todayKey))
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

export function formatHistoryTimestamp(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  } catch {
    return iso;
  }
}

export function getTodayIsoDateKey(): string {
  return toDateKey(new Date());
}

export function validateTaskEntry(input: {
  title: string;
  description: string;
  dateKey: string;
  priority: Priority;
  category: string;
  status: TaskStatus;
  recurrence: TaskRecurrence;
}): ValidationResult<{
  title: string;
  description: string;
  dateKey: string;
  priority: Priority;
  category: string;
  status: TaskStatus;
  completed: boolean;
  recurrence: TaskRecurrence;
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
    return { ok: false, error: 'Please choose a valid due date.' };
  }
  if (!['low', 'medium', 'high'].includes(input.priority)) {
    return { ok: false, error: 'Please choose a valid priority.' };
  }
  if (category.length > SCHEMA_LIMITS.taskCategoryMax) {
    return { ok: false, error: 'Category name is too long.' };
  }
  if (!TASK_STATUSES.includes(input.status)) {
    return { ok: false, error: 'Please choose a valid task status.' };
  }
  if (!TASK_RECURRENCES.includes(input.recurrence)) {
    return { ok: false, error: 'Please choose a valid recurrence schedule.' };
  }

  return {
    ok: true,
    value: {
      title,
      description,
      dateKey: input.dateKey,
      priority: input.priority,
      category,
      status: input.status,
      completed: input.status === 'done',
      recurrence: input.recurrence,
    },
  };
}
