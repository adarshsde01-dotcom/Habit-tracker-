import React, { useEffect, useState } from 'react';
import { Modal } from '../Modal';
import {
  Priority,
  TASK_CATEGORIES,
  TASK_RECURRENCES,
  TASK_STATUSES,
  TaskItem,
  TaskRecurrence,
  TaskStatus,
} from '../../types/habit';
import {
  TASK_RECURRENCE_LABELS,
  TASK_STATUS_META,
  normalizeTaskStatus,
  validateTaskEntry,
} from '../../utils/taskUtils';

interface TaskFormModalProps {
  open: boolean;
  editing: TaskItem | null;
  defaultDateKey: string;
  onClose: () => void;
  onSubmit: (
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
    editing: TaskItem | null
  ) => Promise<void>;
}

export function TaskFormModal({
  open,
  editing,
  defaultDateKey,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [category, setCategory] = useState<string>('Focus');
  const [dateKey, setDateKey] = useState(defaultDateKey);
  const [status, setStatus] = useState<TaskStatus>('pending');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.title);
      setDescription(editing.description);
      setPriority(editing.priority);
      setCategory(editing.category);
      setDateKey(editing.dateKey);
      setStatus(normalizeTaskStatus(editing));
      setRecurrence(editing.recurrence ?? 'none');
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setCategory('Focus');
      setDateKey(defaultDateKey);
      setStatus('pending');
      setRecurrence('none');
    }
    setFormError(null);
    setSaving(false);
  }, [open, editing, defaultDateKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateTaskEntry({
      title,
      description,
      dateKey,
      priority,
      category,
      status,
      recurrence,
    });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(res.value, editing);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit task' : 'New daily task'}
      subtitle="Changes persist immediately across your workspace."
    >
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {formError && (
          <p className="text-xs text-[#F2B1A4] bg-[#4A221A]/60 border border-[#8B4739]/60 rounded-lg px-3 py-2">
            {formError}
          </p>
        )}

        <div>
          <label htmlFor="task-title" className="block text-xs text-[#A99A8D] mb-1.5">
            Task name
          </label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Review quarterly strategy memo"
            maxLength={120}
            className="espresso-input px-3.5 py-2.5 text-sm"
            autoFocus
          />
        </div>

        <div>
          <label htmlFor="task-desc" className="block text-xs text-[#A99A8D] mb-1.5">
            Description (optional)
          </label>
          <textarea
            id="task-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add helpful context or next steps…"
            maxLength={400}
            rows={3}
            className="espresso-input px-3.5 py-2.5 text-sm resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="task-date" className="block text-xs text-[#A99A8D] mb-1.5">
              Due date
            </label>
            <input
              id="task-date"
              type="date"
              value={dateKey}
              onChange={(e) => setDateKey(e.target.value)}
              className="espresso-input px-3 py-2 text-xs font-mono-num"
            />
          </div>

          <div>
            <label htmlFor="task-category" className="block text-xs text-[#A99A8D] mb-1.5">
              Category
            </label>
            <select
              id="task-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="espresso-input px-3 py-2 text-xs"
            >
              {TASK_CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-[#1A120E]">
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-priority" className="block text-xs text-[#A99A8D] mb-1.5">
              Priority
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="espresso-input px-3 py-2 text-xs"
            >
              <option value="high" className="bg-[#1A120E]">High</option>
              <option value="medium" className="bg-[#1A120E]">Medium</option>
              <option value="low" className="bg-[#1A120E]">Low</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="task-status" className="block text-xs text-[#A99A8D] mb-1.5">
              Status
            </label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="espresso-input px-3 py-2 text-xs"
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s} className="bg-[#1A120E]">
                  {TASK_STATUS_META[s].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-recurrence" className="block text-xs text-[#A99A8D] mb-1.5">
              Repeat
            </label>
            <select
              id="task-recurrence"
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as TaskRecurrence)}
              className="espresso-input px-3 py-2 text-xs"
            >
              {TASK_RECURRENCES.map((r) => (
                <option key={r} value={r} className="bg-[#1A120E]">
                  {TASK_RECURRENCE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="btn-espresso px-4 py-2 rounded-xl text-xs font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-bronze px-5 py-2 rounded-xl text-xs font-medium disabled:opacity-60"
          >
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Add task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
