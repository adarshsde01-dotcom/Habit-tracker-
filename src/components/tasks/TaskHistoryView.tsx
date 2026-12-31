import React, { useMemo, useState } from 'react';
import { ArrowRight, History, Trash2 } from 'lucide-react';
import { TaskHistoryEntry, TaskItem, TaskStatus } from '../../types/habit';
import { formatShortDate } from '../../utils/dateUtils';
import { formatHistoryTimestamp, normalizeTaskStatus } from '../../utils/taskUtils';
import { StatusBadge, TaskStatusMenu } from './TaskStatusMenu';

interface TaskHistoryViewProps {
  history: TaskHistoryEntry[];
  tasks: TaskItem[];
  onChangeLiveStatus: (taskId: string, nextStatus: TaskStatus) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

type HistoryFilter = 'all' | TaskStatus;

export function TaskHistoryView({
  history,
  tasks,
  onChangeLiveStatus,
  onDeleteEntry,
}: TaskHistoryViewProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');

  const taskMap = useMemo(() => {
    const map = new Map<string, TaskItem>();
    for (const t of tasks) map.set(t.id, t);
    return map;
  }, [tasks]);

  const counts = useMemo(() => {
    const c: Record<HistoryFilter, number> = {
      all: history.length,
      done: 0,
      incomplete: 0,
      skipped: 0,
      pending: 0,
    };
    for (const h of history) {
      c[h.newStatus] = (c[h.newStatus] ?? 0) + 1;
    }
    return c;
  }, [history]);

  const sortedHistory = useMemo(() => {
    const list = [...history].sort((a, b) => b.changedAt.localeCompare(a.changedAt));
    if (filter === 'all') return list;
    return list.filter((h) => h.newStatus === filter);
  }, [history, filter]);

  const filterTabs: { id: HistoryFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'done', label: 'Completed' },
    { id: 'incomplete', label: 'Incomplete' },
    { id: 'skipped', label: 'Skipped' },
    { id: 'pending', label: 'Pending' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inset-well inline-flex flex-wrap items-center gap-0.5 p-1 rounded-xl">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap tabular-nums ${
                filter === tab.id
                  ? 'bg-[#3C281E] text-[#F5EDE5] shadow-[inset_0_1px_0_rgba(245,237,229,0.12)]'
                  : 'text-[#A99A8D] hover:text-[#F5EDE5]'
              }`}
            >
              {tab.label} ({counts[tab.id]})
            </button>
          ))}
        </div>
        <span className="text-xs text-[#A99A8D] tabular-nums">
          {sortedHistory.length} status {sortedHistory.length === 1 ? 'change' : 'changes'}
        </span>
      </div>

      {sortedHistory.length === 0 ? (
        <div className="inset-well p-8 text-center">
          <History className="w-6 h-6 text-[#8B5E3C] mx-auto mb-2.5" />
          <p className="text-sm text-[#F5EDE5] font-medium">No status history yet</p>
          <p className="text-xs text-[#A99A8D] mt-1">
            Status updates you make will appear here with dates and timestamps.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[520px] overflow-y-auto custom-scroll pr-1">
          {sortedHistory.map((entry) => {
            const liveTask = taskMap.get(entry.taskId);
            const liveStatus = liveTask ? normalizeTaskStatus(liveTask) : null;
            return (
              <div
                key={entry.id}
                className="task-plank rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <h4 className="text-sm font-medium text-[#F5EDE5] truncate">
                      {entry.taskTitle}
                    </h4>
                    <span className="text-[11px] text-[#A99A8D] font-mono-num">
                      {formatShortDate(entry.dateKey)} · {formatHistoryTimestamp(entry.changedAt)}
                    </span>
                  </div>

                  <div className="flex items-center flex-wrap gap-2 mt-2">
                    {entry.previousStatus ? (
                      <>
                        <StatusBadge status={entry.previousStatus} compact />
                        <ArrowRight className="w-3 h-3 text-[#7E6D5F]" aria-hidden="true" />
                      </>
                    ) : (
                      <span className="text-[11px] text-[#A99A8D]">Created as</span>
                    )}
                    <StatusBadge status={entry.newStatus} compact />
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {liveTask && liveStatus ? (
                    <TaskStatusMenu
                      taskTitle={liveTask.title}
                      currentStatus={liveStatus}
                      variant="badge"
                      onSelect={(next) => void onChangeLiveStatus(liveTask.id, next)}
                    />
                  ) : (
                    <span className="text-[11px] text-[#7E6D5F]">Task removed</span>
                  )}
                  <button
                    type="button"
                    onClick={() => void onDeleteEntry(entry.id)}
                    aria-label={`Delete history record for "${entry.taskTitle}"`}
                    className="btn-subtle w-7 h-7 rounded-lg flex items-center justify-center hover:text-[#E28A78]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
