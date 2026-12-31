import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, Check, Circle, MinusCircle, ChevronDown } from 'lucide-react';
import { TASK_STATUSES, TaskStatus } from '../../types/habit';
import { TASK_STATUS_META } from '../../utils/taskUtils';

export const STATUS_VISUALS: Record<
  TaskStatus,
  {
    textClass: string;
    bgClass: string;
    borderClass: string;
    iconBoxClass: string;
    label: string;
    actionLabel: string;
  }
> = {
  done: {
    textClass: 'text-[#87B38E]',
    bgClass: 'bg-[#1D2C20]/85',
    borderClass: 'border-[#4E7456]/60',
    iconBoxClass:
      'bg-gradient-to-b from-[#2F4A35] to-[#1E3123] text-[#9BC6A2] border border-[#567E5E]/70 shadow-[inset_0_1px_0_rgba(200,235,205,0.18)]',
    label: 'Done',
    actionLabel: TASK_STATUS_META.done.actionLabel,
  },
  incomplete: {
    textClass: 'text-[#D48172]',
    bgClass: 'bg-[#361E19]/85',
    borderClass: 'border-[#8B4D42]/65',
    iconBoxClass:
      'bg-gradient-to-b from-[#4B2620] to-[#321814] text-[#DF9486] border border-[#925145]/75 shadow-[inset_0_1px_0_rgba(240,195,185,0.14)]',
    label: 'Incomplete',
    actionLabel: TASK_STATUS_META.incomplete.actionLabel,
  },
  skipped: {
    textClass: 'text-[#A99A8D]',
    bgClass: 'bg-[#26201C]/85',
    borderClass: 'border-[#5B4B40]/65',
    iconBoxClass:
      'bg-[#241E1A] text-[#9E8F82] border border-[#5C4C41]/70 shadow-[inset_0_1px_0_rgba(245,237,229,0.08)]',
    label: 'Skipped',
    actionLabel: TASK_STATUS_META.skipped.actionLabel,
  },
  pending: {
    textClass: 'text-[#C9B9AA]',
    bgClass: 'bg-[#16100C]/85',
    borderClass: 'border-[#5C4234]/75',
    iconBoxClass:
      'bg-[#140E0B] text-[#8E7C6D] border border-[#5C4234] hover:border-[#C69367] shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]',
    label: 'Pending',
    actionLabel: TASK_STATUS_META.pending.actionLabel,
  },
};

export function StatusIcon({ status, className = 'w-3.5 h-3.5' }: { status: TaskStatus; className?: string }) {
  if (status === 'done') return <Check className={`${className} stroke-[2.5]`} />;
  if (status === 'incomplete') return <AlertCircle className={className} />;
  if (status === 'skipped') return <MinusCircle className={className} />;
  return <Circle className={className} />;
}

export function StatusBadge({ status, compact = false }: { status: TaskStatus; compact?: boolean }) {
  const vis = STATUS_VISUALS[status];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border font-medium leading-none transition-colors duration-200 ${vis.bgClass} ${vis.borderClass} ${vis.textClass} ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[11px]'
      }`}
    >
      <StatusIcon status={status} className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
      <span>{vis.label}</span>
    </span>
  );
}

interface TaskStatusMenuProps {
  taskTitle: string;
  currentStatus: TaskStatus;
  onSelect: (status: TaskStatus) => void;
  variant?: 'icon' | 'badge';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  triggerRefExternal?: React.RefObject<HTMLButtonElement | null>;
}

export function TaskStatusMenu({
  taskTitle,
  currentStatus,
  onSelect,
  variant = 'icon',
  open: controlledOpen,
  onOpenChange,
  triggerRefExternal,
}: TaskStatusMenuProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : uncontrolledOpen;
  const setOpen = (next: boolean) => {
    if (!isControlled) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  const localTriggerRef = useRef<HTMLButtonElement | null>(null);
  const triggerRef = triggerRefExternal ?? localTriggerRef;
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean } | null>(null);

  useLayoutEffect(() => {
    if (!isOpen || !triggerRef.current) return;
    const updatePosition = () => {
      const el = triggerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const menuWidth = 236;
      const menuHeight = 182;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUp = spaceBelow < menuHeight + 12 && rect.top > menuHeight + 12;
      const left = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));
      const top = openUp ? Math.max(8, rect.top - menuHeight - 6) : Math.min(rect.bottom + 6, window.innerHeight - menuHeight - 8);
      setCoords({ top, left, openUp });
    };
    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, triggerRef]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      setOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, triggerRef]);

  const vis = STATUS_VISUALS[currentStatus];

  const handleChoose = (status: TaskStatus) => {
    onSelect(status);
    setOpen(false);
  };

  return (
    <>
      <button
        ref={(node) => {
          localTriggerRef.current = node;
          if (triggerRefExternal) {
            triggerRefExternal.current = node;
          }
        }}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(!isOpen);
        }}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Change status for "${taskTitle}" (currently ${vis.label})`}
        className={
          variant === 'icon'
            ? `mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C69367] ${vis.iconBoxClass}`
            : `inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-medium transition-all duration-200 hover:border-[#C69367]/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C69367] ${vis.bgClass} ${vis.borderClass} ${vis.textClass}`
        }
      >
        <StatusIcon status={currentStatus} className={variant === 'icon' ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
        {variant === 'badge' && (
          <>
            <span>{vis.label}</span>
            <ChevronDown className="w-3 h-3 opacity-75" />
          </>
        )}
      </button>

      {isOpen &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={`Status options for ${taskTitle}`}
            style={{ top: coords.top, left: coords.left }}
            onClick={(e) => e.stopPropagation()}
            className="fixed z-50 w-[236px] rounded-xl border border-[#5A4032] bg-[#1C1410]/98 p-1.5 shadow-[0_18px_40px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(245,237,229,0.08)] backdrop-blur-md transition-all duration-150 ease-out"
          >
            <div className="px-2.5 py-1.5 text-[10px] font-medium tracking-wider uppercase text-[#A99A8D] border-b border-[#3D2B22] mb-1">
              Update status
            </div>
            {TASK_STATUSES.map((status) => {
              const optionVis = STATUS_VISUALS[status];
              const isSelected = status === currentStatus;
              return (
                <button
                  key={status}
                  type="button"
                  role="menuitem"
                  onClick={() => handleChoose(status)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors duration-150 ${
                    isSelected
                      ? `${optionVis.bgClass} ${optionVis.textClass} border ${optionVis.borderClass}`
                      : 'text-[#E7DACD] border border-transparent hover:bg-[#2E2019] hover:text-[#F5EDE5]'
                  }`}
                >
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <span className={optionVis.textClass}>
                      <StatusIcon status={status} className="w-3.5 h-3.5 shrink-0" />
                    </span>
                    <span>{optionVis.actionLabel}</span>
                  </span>
                  {isSelected && <span className="text-[10px] opacity-80 shrink-0">Current</span>}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
