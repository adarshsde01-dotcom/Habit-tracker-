import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateTaskStatusBreakdown,
  getNextRecurrenceDate,
  getOverdueTasks,
  isTaskOverdue,
  normalizeTaskStatus,
  validateTaskEntry,
} from './taskUtils';
import { TaskItem } from '../types/habit';

function makeTask(overrides: Partial<TaskItem> = {}): TaskItem {
  return {
    id: 't-1',
    title: 'Sample task',
    description: '',
    dateKey: '2026-12-31',
    completed: false,
    priority: 'medium',
    category: 'Focus',
    ...overrides,
  };
}

test('normalizeTaskStatus handles legacy completed flag and explicit statuses', () => {
  assert.equal(normalizeTaskStatus(makeTask({ completed: true })), 'done');
  assert.equal(normalizeTaskStatus(makeTask({ completed: false })), 'pending');
  assert.equal(normalizeTaskStatus(makeTask({ completed: false, status: 'skipped' })), 'skipped');
  assert.equal(normalizeTaskStatus(makeTask({ completed: false, status: 'incomplete' })), 'incomplete');
  assert.equal(normalizeTaskStatus(makeTask({ completed: true, status: 'pending' })), 'pending');
});

test('calculateTaskStatusBreakdown excludes skipped from completed count while dividing by total scheduled', () => {
  const tasks: TaskItem[] = [
    makeTask({ id: '1', status: 'done', completed: true }),
    makeTask({ id: '2', status: 'done', completed: true }),
    makeTask({ id: '3', status: 'incomplete', completed: false }),
    makeTask({ id: '4', status: 'skipped', completed: false }),
    makeTask({ id: '5', status: 'pending', completed: false }),
  ];
  const res = calculateTaskStatusBreakdown(tasks, '2026-12-31');
  assert.equal(res.total, 5);
  assert.equal(res.done, 2);
  assert.equal(res.incomplete, 1);
  assert.equal(res.skipped, 1);
  assert.equal(res.pending, 1);
  assert.equal(res.remaining, 2);
  // 2 done / 5 total scheduled = 40% (skipped does NOT count as completed)
  assert.equal(res.percent, 40);
});

test('overdue detection flags past pending/incomplete tasks but ignores done/skipped', () => {
  const today = '2026-12-31';
  const tasks: TaskItem[] = [
    makeTask({ id: 'a', dateKey: '2026-12-29', status: 'pending', completed: false }),
    makeTask({ id: 'b', dateKey: '2026-12-30', status: 'incomplete', completed: false }),
    makeTask({ id: 'c', dateKey: '2026-12-28', status: 'done', completed: true }),
    makeTask({ id: 'd', dateKey: '2026-12-28', status: 'skipped', completed: false }),
    makeTask({ id: 'e', dateKey: '2026-12-31', status: 'pending', completed: false }),
  ];
  assert.equal(isTaskOverdue(tasks[0], today), true);
  assert.equal(isTaskOverdue(tasks[1], today), true);
  assert.equal(isTaskOverdue(tasks[2], today), false);
  assert.equal(isTaskOverdue(tasks[3], today), false);
  assert.equal(isTaskOverdue(tasks[4], today), false);
  assert.deepEqual(getOverdueTasks(tasks, today).map((t) => t.id), ['a', 'b']);
});

test('getNextRecurrenceDate advances daily, weekly, and weekdays cleanly', () => {
  assert.equal(getNextRecurrenceDate('2026-12-31', 'none'), null);
  assert.equal(getNextRecurrenceDate('2026-12-31', 'daily'), '2027-01-01');
  assert.equal(getNextRecurrenceDate('2026-12-31', 'weekly'), '2027-01-07');
  // 2027-01-01 is a Friday -> next weekday is Monday 2027-01-04
  assert.equal(getNextRecurrenceDate('2027-01-01', 'weekdays'), '2027-01-04');
});

test('validateTaskEntry syncs completed flag with status and rejects invalid fields', () => {
  const ok = validateTaskEntry({
    title: '  Ship release  ',
    description: 'Notes',
    dateKey: '2026-12-31',
    priority: 'high',
    category: 'Focus',
    status: 'done',
    recurrence: 'daily',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.completed, true);
    assert.equal(ok.value.title, 'Ship release');
  }
  const skipped = validateTaskEntry({
    title: 'Optional errand',
    description: '',
    dateKey: '2026-12-31',
    priority: 'low',
    category: 'Home',
    status: 'skipped',
    recurrence: 'none',
  });
  assert.equal(skipped.ok, true);
  if (skipped.ok) {
    assert.equal(skipped.value.completed, false);
  }
  assert.equal(
    validateTaskEntry({
      title: '   ',
      description: '',
      dateKey: '2026-12-31',
      priority: 'low',
      category: 'Home',
      status: 'pending',
      recurrence: 'none',
    }).ok,
    false
  );
});
