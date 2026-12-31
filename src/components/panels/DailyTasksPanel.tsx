import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Copy,
  History,
  ListChecks,
  Maximize2,
  Pencil,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { BentoPanel } from '../BentoPanel';
import { useHabitStore } from '../../context/HabitContext';
import { Priority, TaskItem, TaskRecurrence, TaskStatus } from '../../types/habit';
import { formatShortDate } from '../../utils/dateUtils';
import {
  calculateTaskStatusBreakdown,
  getOverdueTasks,
  isTaskOverdue,
  normalizeTaskStatus,
  TASK_RECURRENCE_LABELS,
} from '../../utils/taskUtils';
import { StatusBadge, TaskStatusMenu } from '../tasks/TaskStatusMenu';
import { TaskFormModal } from '../tasks/TaskFormModal';
import { TaskHistoryView } from '../tasks/TaskHistoryView';

interface DailyTasksPanelProps {
  expanded?: boolean;
  onExpand?: () => void;
  className?: string;
}

type StatusFilter = 'all' | TaskStatus;
type ExpandedTab = 'tasks' | 'overdue' | 'history';

const PRIORITY_LABEL: Record<Priority, string> = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

const STATUS_ORDER: Record<TaskStatus, number> = {
  incomplete: 0,
  pending: 1,
  done: 2,
  skipped: 3,
};

const CARD_ACCENT_BY_STATUS: Record<TaskStatus, string> = {
  done: 'border-[#4E7456]/45 bg-[#1B221D]/40',
  incomplete: 'border-[#8B4D42]/50 bg-[#2A1916]/45',
  skipped: 'border-[#54463C]/55 opacity-75',
  pending: '',
};

interface TaskRowProps {
  task: TaskItem;
  todayKey: string;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  onStatusChange: (taskId: string, nextStatus: TaskStatus) => void;
  onEdit: (task: TaskItem) => void;
  onDuplicate: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onMoveToToday?: (task: TaskItem) => void;
  showDueDate?: boolean;
}

function TaskRow({
  task,
  todayKey,
  menuOpen,
  onMenuOpenChange,
  onStatusChange,
  onEdit,
  onDuplicate,
  onDelete,
  onMoveToToday,
  showDueDate = false,
}: TaskRowProps) {
  const status = normalizeTaskStatus(task);
  const overdue = isTaskOverdue(task, todayKey);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const recurrence = task.recurrence ?? 'none';

  return (
    <article
      onClick={() => onMenuOpenChange(!menuOpen)}
      className={`task-plank rounded-xl p-3 flex items-start gap-2.5 cursor-pointer transition-all duration-200 hover:border-[#7A5743] ${CARD_ACCENT_BY_STATUS[status]}`}
    >
      <TaskStatusMenu
        taskTitle={task.title}
        currentStatus={status}
        open={menuOpen}
        onOpenChange={onMenuOpenChange}
        onSelect={(next) => onStatusChange(task.id, next)}
        triggerRefExternal={triggerRef}
      />

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3
              className={`text-sm font-medium leading-snug break-words transition-colors duration-200 ${
                status === 'skipped'
                  ? 'line-through text-[#9C8D80]'
                  : status === 'done'
                    ? 'text-[#D4DFD5]'
                    : 'text-[#F5EDE5]'
              }`}
            >
              {task.title}
            </h3>
          </div>
          <div
            className="flex items-center gap-0.5 shrink-0"
            onClick={(e) => e.stopPropagation()}
          >
            {onMoveToToday && (
              <button
                type="button"
                onClick={() => onMoveToToday(task)}
                aria-label={`Move "${task.title}" to today`}
                className="btn-subtle px-2 h-7 rounded-lg text-[10px] font-medium whitespace-nowrap"
              >
                Today
              </button>
            )}
            <button
              type="button"
              onClick={() => onDuplicate(task.id)}
              aria-label={`Duplicate task "${task.title}"`}
              title="Duplicate task"
              className="btn-subtle w-7 h-7 rounded-lg flex items-center justify-center"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label={`Edit task "${task.title}"`}
              title="Edit task"
              className="btn-subtle w-7 h-7 rounded-lg flex items-center justify-center"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(task.id)}
              aria-label={`Delete task "${task.title}"`}
              title="Delete task"
              className="btn-subtle w-7 h-7 rounded-lg flex items-center justify-center hover:text-[#E28A78]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {task.description && (
          <p className="text-xs text-[#A99A8D] mt-1 leading-relaxed break-words">
            {task.description}
          </p>
        )}

        <div className="flex items-center flex-wrap gap-x-2 gap-y-1.5 mt-2 text-[11px] text-[#A99A8D]">
          <StatusBadge status={status} compact />
          {overdue && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#8B4D42]/60 bg-[#361E19]/70 px-1.5 py-0.5 text-[10px] font-medium text-[#D48172]">
              <AlertTriangle className="w-2.5 h-2.5" />
              Overdue
            </span>
          )}
          <span className="text-[#C7B6A6]">{task.category}</span>
          <span aria-hidden="true">·</span>
          <span className={task.priority === 'high' ? 'text-[#D6A276]' : ''}>
            {PRIORITY_LABEL[task.priority]}
          </span>
          {showDueDate && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-num">{formatShortDate(task.dateKey)}</span>
            </>
          )}
          {recurrence !== 'none' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#B79D88]">
                <Repeat className="w-2.5 h-2.5" />
                {TASK_RECURRENCE_LABELS[recurrence].replace(' (Mon–Fri)', '')}
              </span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export function DailyTasksPanel({ expanded = false, onExpand, className = '' }: DailyTasksPanelProps) {
  const {
    data,
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    addTask,
    updateTask,
    setTaskStatus,
    duplicateTask,
    deleteTask,
    deleteTaskHistoryEntry,
  } = useHabitStore();

  const [filter, setFilter] = useState<StatusFilter>('all');
  const [expandedTab, setExpandedTab] = useState<ExpandedTab>('tasks');
  const [showOverdueCompact, setShowOverdueCompact] = useState(false);
  const [openMenuTaskId, setOpenMenuTaskId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);

  const breakdown = useMemo(
    () => calculateTaskStatusBreakdown(data.tasks, selectedDateKey),
    [data.tasks, selectedDateKey]
  );

  const overdueTasks = useMemo(
    () => getOverdueTasks(data.tasks, todayKey),
    [data.tasks, todayKey]
  );

  const visibleTasks = useMemo(() => {
    const sorted = [...breakdown.dayTasks].sort((a, b) => {
      const sa = STATUS_ORDER[normalizeTaskStatus(a)];
      const sb = STATUS_ORDER[normalizeTaskStatus(b)];
      if (sa !== sb) return sa - sb;
      const pWeight: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
      return pWeight[a.priority] - pWeight[b.priority];
    });
    if (filter === 'all') return sorted;
    return sorted.filter((t) => normalizeTaskStatus(t) === filter);
  }, [breakdown.dayTasks, filter]);

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All Tasks', count: breakdown.total },
    { id: 'pending', label: 'Pending', count: breakdown.pending },
    { id: 'done', label: 'Done', count: breakdown.done },
    { id: 'incomplete', label: 'Incomplete', count: breakdown.incomplete },
    { id: 'skipped', label: 'Skipped', count: breakdown.skipped },
  ];

  const compactFilterTabs: { id: StatusFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: breakdown.total },
    { id: 'pending', label: 'Pending', count: breakdown.pending },
    { id: 'done', label: 'Done', count: breakdown.done },
    { id: 'incomplete', label: 'Incomp.', count: breakdown.incomplete },
    { id: 'skipped', label: 'Skipped', count: breakdown.skipped },
  ];

  const openAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (task: TaskItem) => {
    setEditing(task);
    setModalOpen(true);
  };

  const handleFormSubmit = async (
    value: {
      title: string;
      description: string;
      dateKey: string;
      priority: Priority;
      category: string;
      status: TaskStatus;
      completed: boolean;
      recurrence: TaskRecurrence;
    },
    editingTask: TaskItem | null
  ) => {
    if (editingTask) {
      await updateTask({ ...editingTask, ...value });
    } else {
      await addTask(value);
    }
  };

  const handleMoveToToday = async (task: TaskItem) => {
    await updateTask({ ...task, dateKey: todayKey });
  };

  const handleMenuOpenChange = (taskId: string, open: boolean) => {
    setOpenMenuTaskId(open ? taskId : null);
  };

  const renderEmpty = (message: string, sub: string, icon?: React.ReactNode) => (
    <div className="inset-well p-6 text-center my-2 flex flex-col items-center justify-center">
      <div className="w-10 h-10 rounded-xl bg-[#1E1510] border border-[#49352B] flex items-center justify-center mb-3 text-[#C69367]">
        {icon ?? <ListChecks className="w-5 h-5" />}
      </div>
      <p className="text-sm text-[#F5EDE5] font-medium">{message}</p>
      <p className="text-xs text-[#A99A8D] mt-1 mb-4 max-w-[230px] leading-relaxed">{sub}</p>
      <button
        type="button"
        onClick={openAdd}
        className="btn-espresso px-4 py-2 rounded-lg text-xs font-medium"
      >
        Create task
      </button>
    </div>
  );

  return (
    <BentoPanel
      id="section-daily-tasks"
      ariaLabel="Daily Tasks"
      featured
      tiltStrength={expanded ? 0 : undefined}
      className={`p-5 sm:p-6 ${className}`}
    >
      {/* Panel Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h2 className="font-display text-2xl sm:text-[1.65rem] font-semibold tracking-wide text-[#F5EDE5] leading-tight">
            Daily Tasks
          </h2>
          <p className="text-xs text-[#A99A8D] mt-1 tabular-nums">
            {formatShortDate(selectedDateKey)} · {breakdown.done} of {breakdown.total} done
            {breakdown.skipped > 0 ? ` · ${breakdown.skipped} skipped` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {expanded && (
            <input
              type="date"
              value={selectedDateKey}
              onChange={(e) => {
                if (e.target.value) setSelectedDateKey(e.target.value);
              }}
              aria-label="Select task date"
              className="espresso-input px-2.5 py-1.5 text-xs font-mono-num w-auto"
            />
          )}
          {!expanded && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label="Open full Tasks view"
              className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={openAdd}
            className="btn-bronze inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Add task
          </button>
        </div>
      </div>

      {/* Expanded navigation tabs */}
      {expanded && (
        <div className="inset-well grid grid-cols-3 sm:inline-flex sm:self-start items-center gap-1 p-1 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => setExpandedTab('tasks')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors ${
              expandedTab === 'tasks'
                ? 'bg-[#3C281E] text-[#F5EDE5] shadow-[inset_0_1px_0_rgba(245,237,229,0.12)]'
                : 'text-[#A99A8D] hover:text-[#F5EDE5]'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5 shrink-0" />
            Tasks ({breakdown.total})
          </button>
          <button
            type="button"
            onClick={() => setExpandedTab('overdue')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors ${
              expandedTab === 'overdue'
                ? 'bg-[#3C281E] text-[#F5EDE5] shadow-[inset_0_1px_0_rgba(245,237,229,0.12)]'
                : overdueTasks.length > 0
                  ? 'text-[#D48172] hover:text-[#F5EDE5]'
                  : 'text-[#A99A8D] hover:text-[#F5EDE5]'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5 shrink-0" />
            Overdue ({overdueTasks.length})
          </button>
          <button
            type="button"
            onClick={() => setExpandedTab('history')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-medium whitespace-nowrap transition-colors ${
              expandedTab === 'history'
                ? 'bg-[#3C281E] text-[#F5EDE5] shadow-[inset_0_1px_0_rgba(245,237,229,0.12)]'
                : 'text-[#A99A8D] hover:text-[#F5EDE5]'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            History ({(data.taskHistory || []).length})
          </button>
        </div>
      )}

      {/* Expanded History Tab */}
      {expanded && expandedTab === 'history' ? (
        <TaskHistoryView
          history={data.taskHistory || []}
          tasks={data.tasks}
          onChangeLiveStatus={setTaskStatus}
          onDeleteEntry={deleteTaskHistoryEntry}
        />
      ) : expanded && expandedTab === 'overdue' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#A99A8D]">
              Past-due tasks still marked Pending or Incomplete.
            </p>
            <span className="text-xs font-mono-num text-[#D48172]">
              {overdueTasks.length} overdue
            </span>
          </div>
          {overdueTasks.length === 0 ? (
            <div className="inset-well p-8 text-center">
              <p className="text-sm text-[#F5EDE5] font-medium">All caught up</p>
              <p className="text-xs text-[#A99A8D] mt-1">
                No overdue tasks remain from earlier dates.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto custom-scroll pr-1">
              {overdueTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  todayKey={todayKey}
                  showDueDate
                  menuOpen={openMenuTaskId === task.id}
                  onMenuOpenChange={(open) => handleMenuOpenChange(task.id, open)}
                  onStatusChange={(id, next) => void setTaskStatus(id, next)}
                  onEdit={openEdit}
                  onDuplicate={(id) => void duplicateTask(id)}
                  onDelete={(id) => void deleteTask(id)}
                  onMoveToToday={(t) => void handleMoveToToday(t)}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Progress & Status Summary */}
          {expanded ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-5">
              {[
                { label: 'Total Tasks', value: breakdown.total, color: 'text-[#F5EDE5]' },
                { label: 'Completed', value: breakdown.done, color: 'text-[#87B38E]' },
                { label: 'Incomplete', value: breakdown.incomplete, color: 'text-[#D48172]' },
                { label: 'Skipped', value: breakdown.skipped, color: 'text-[#A99A8D]' },
                { label: 'Pending', value: breakdown.pending, color: 'text-[#C9B9AA]' },
                { label: 'Completion', value: `${breakdown.percent}%`, color: 'text-[#C69367]' },
              ].map((stat) => (
                <div key={stat.label} className="inset-well rounded-xl px-3.5 py-2.5">
                  <p className="text-[11px] text-[#A99A8D]">{stat.label}</p>
                  <p className={`font-mono-num text-xl font-medium mt-0.5 ${stat.color}`}>
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          ) : null}

          {/* Progress Bar */}
          <div className="mb-3.5">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs text-[#A99A8D] truncate">
                  {expanded ? 'Completion rate (skipped excluded)' : 'Completion rate'}
                </span>
                {!expanded && overdueTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowOverdueCompact((v) => !v)}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      showOverdueCompact
                        ? 'bg-[#46251F] border-[#8B4D42]/80 text-[#F2B1A4]'
                        : 'bg-[#2C1915]/70 border-[#6E3D34]/60 text-[#D48172] hover:border-[#8B4D42]'
                    }`}
                  >
                    <AlertTriangle className="w-2.5 h-2.5" />
                    Overdue ({overdueTasks.length})
                  </button>
                )}
              </div>
              <span className="font-mono-num text-sm font-medium text-[#C69367] shrink-0">
                {breakdown.percent}%
              </span>
            </div>
            <div
              className="progress-track h-2.5 rounded-full w-full"
              role="progressbar"
              aria-valuenow={breakdown.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Daily task completion progress"
            >
              <div
                className="progress-fill-bronze h-full rounded-full transition-all duration-300"
                style={{ width: `${breakdown.percent}%` }}
              />
            </div>
            {!expanded && (
              <div className="grid grid-cols-4 gap-1.5 mt-2.5">
                <div className="inset-well rounded-lg px-2 py-1.5 text-center">
                  <p className="text-[10px] text-[#A99A8D]">Done</p>
                  <p className="font-mono-num text-xs font-medium text-[#87B38E]">{breakdown.done}</p>
                </div>
                <div className="inset-well rounded-lg px-2 py-1.5 text-center">
                  <p className="text-[10px] text-[#A99A8D]">Incomp.</p>
                  <p className="font-mono-num text-xs font-medium text-[#D48172]">{breakdown.incomplete}</p>
                </div>
                <div className="inset-well rounded-lg px-2 py-1.5 text-center">
                  <p className="text-[10px] text-[#A99A8D]">Skipped</p>
                  <p className="font-mono-num text-xs font-medium text-[#A99A8D]">{breakdown.skipped}</p>
                </div>
                <div className="inset-well rounded-lg px-2 py-1.5 text-center">
                  <p className="text-[10px] text-[#A99A8D]">Pending</p>
                  <p className="font-mono-num text-xs font-medium text-[#C9B9AA]">{breakdown.pending}</p>
                </div>
              </div>
            )}
          </div>

          {/* Filter Tabs with counts */}
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="inset-well flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg">
              {(expanded ? filterTabs : compactFilterTabs).map((tab) => {
                const active = !showOverdueCompact && filter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setShowOverdueCompact(false);
                      setFilter(tab.id);
                    }}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap tabular-nums ${
                      active
                        ? 'bg-[#3C281E] text-[#F5EDE5] shadow-[inset_0_1px_0_rgba(245,237,229,0.12)]'
                        : 'text-[#A99A8D] hover:text-[#F5EDE5]'
                    }`}
                  >
                    {tab.label} ({tab.count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Task List */}
          <div
            className={`flex-1 space-y-2.5 overflow-y-auto custom-scroll pr-1 ${
              expanded ? 'max-h-[540px]' : 'max-h-[340px] xl:max-h-[400px]'
            }`}
          >
            {!expanded && showOverdueCompact ? (
              overdueTasks.length === 0 ? (
                renderEmpty('No overdue tasks', 'You are caught up on earlier dates.')
              ) : (
                overdueTasks.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    todayKey={todayKey}
                    showDueDate
                    menuOpen={openMenuTaskId === task.id}
                    onMenuOpenChange={(open) => handleMenuOpenChange(task.id, open)}
                    onStatusChange={(id, next) => void setTaskStatus(id, next)}
                    onEdit={openEdit}
                    onDuplicate={(id) => void duplicateTask(id)}
                    onDelete={(id) => void deleteTask(id)}
                    onMoveToToday={(t) => void handleMoveToToday(t)}
                  />
                ))
              )
            ) : visibleTasks.length === 0 ? (
              renderEmpty(
                breakdown.total === 0 ? 'No habits yet' : 'No tasks for this filter',
                breakdown.total === 0
                  ? 'Start building your daily routine.'
                  : 'Switch status filters or add another task.'
              )
            ) : (
              visibleTasks.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  todayKey={todayKey}
                  menuOpen={openMenuTaskId === task.id}
                  onMenuOpenChange={(open) => handleMenuOpenChange(task.id, open)}
                  onStatusChange={(id, next) => void setTaskStatus(id, next)}
                  onEdit={openEdit}
                  onDuplicate={(id) => void duplicateTask(id)}
                  onDelete={(id) => void deleteTask(id)}
                />
              ))
            )}
          </div>
        </>
      )}

      <TaskFormModal
        open={modalOpen}
        editing={editing}
        defaultDateKey={selectedDateKey}
        onClose={() => setModalOpen(false)}
        onSubmit={handleFormSubmit}
      />
    </BentoPanel>
  );
}
