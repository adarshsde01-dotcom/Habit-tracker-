import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Flame, Trophy, Maximize2 } from 'lucide-react';
import { BentoPanel } from '../BentoPanel';
import { useHabitStore } from '../../context/HabitContext';
import {
  formatMonthYear,
  formatShortDate,
  getLastNDaysKeys,
  getMonthCalendarCells,
  parseDateKey,
} from '../../utils/dateUtils';
import { buildActivityMap, calculateStreaks } from '../../utils/metrics';

interface CalendarStreakPanelProps {
  expanded?: boolean;
  onExpand?: () => void;
  className?: string;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

const HEATMAP_STYLES: Record<number, string> = {
  0: 'bg-[#17110D] border-[#2E211A]',
  1: 'bg-[#3C251A] border-[#523426]',
  2: 'bg-[#5B3826] border-[#744831]',
  3: 'bg-[#8B5E3C] border-[#A7744E]',
  4: 'bg-[#C69367] border-[#E2B990]',
};

export function CalendarStreakPanel({
  expanded = false,
  onExpand,
  className = '',
}: CalendarStreakPanelProps) {
  const { data, todayKey, selectedDateKey, setSelectedDateKey } = useHabitStore();
  const initialDate = parseDateKey(selectedDateKey);
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const cells = useMemo(() => getMonthCalendarCells(viewYear, viewMonth), [viewYear, viewMonth]);
  const heatmapDays = expanded ? 168 : 140; // 24 weeks vs 20 weeks to fill full panel width cleanly
  const heatmapKeys = useMemo(
    () => getLastNDaysKeys(todayKey, heatmapDays),
    [todayKey, heatmapDays]
  );

  const activityMap = useMemo(() => {
    const allKeys = Array.from(new Set([...cells.map((c) => c.dateKey), ...heatmapKeys]));
    return buildActivityMap(data, allKeys);
  }, [data, cells, heatmapKeys]);

  const streaks = useMemo(() => calculateStreaks(data, todayKey, 168), [data, todayKey]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  // Group heatmap keys into vertical 7-day columns (GitHub style)
  const heatmapColumns = useMemo(() => {
    const cols: string[][] = [];
    for (let i = 0; i < heatmapKeys.length; i += 7) {
      cols.push(heatmapKeys.slice(i, i + 7));
    }
    return cols;
  }, [heatmapKeys]);

  return (
    <BentoPanel
      id="section-calendar-streak"
      ariaLabel="Calendar with Streak"
      className={`p-5 sm:p-6 ${className}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-2xl sm:text-[1.65rem] font-semibold tracking-wide text-[#F5EDE5] leading-tight">
            Calendar &amp; Streak
          </h2>
          <p className="text-xs text-[#A99A8D] mt-1 tabular-nums">
            {streaks.completedDaysThisMonth} active days this month
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {!expanded && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label="Open full Calendar view"
              className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
            className="btn-espresso w-8 h-8 rounded-lg flex items-center justify-center"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-medium text-[#F5EDE5] min-w-[104px] text-center whitespace-nowrap">
            {formatMonthYear(viewYear, viewMonth)}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
            className="btn-espresso w-8 h-8 rounded-lg flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main split: Monthly Calendar + Streak Stats */}
      <div className={`grid gap-4 ${expanded ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1 sm:grid-cols-12'}`}>
        {/* Interactive Monthly Calendar */}
        <div className={`inset-well p-3 ${expanded ? 'lg:col-span-8' : 'sm:col-span-8'}`}>
          <div className="grid grid-cols-7 gap-1 mb-1.5">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[10px] font-medium text-[#A99A8D] py-0.5"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const level = activityMap[cell.dateKey] ?? 0;
              const isSelected = cell.dateKey === selectedDateKey;
              const isToday = cell.dateKey === todayKey;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDateKey(cell.dateKey)}
                  aria-label={`Select ${formatShortDate(cell.dateKey)}, activity level ${level} of 4`}
                  aria-pressed={isSelected}
                  className={`relative h-8 rounded-lg text-[11px] font-mono-num flex flex-col items-center justify-center transition-all duration-150 ${
                    !cell.inCurrentMonth ? 'opacity-30' : ''
                  } ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#A3714A] to-[#7B4E2E] text-[#FDF8F3] font-semibold shadow-[inset_0_1px_0_rgba(255,240,224,0.35),0_4px_10px_-3px_rgba(0,0,0,0.75)] border border-[#E2B990]/60'
                      : isToday
                        ? 'bg-[#33231A] text-[#F5EDE5] border border-[#C69367]/70'
                        : 'text-[#E3D7CB] hover:bg-[#2F2119] border border-transparent'
                  }`}
                >
                  <span className="leading-none">{cell.dayNumber}</span>
                  <span
                    aria-hidden="true"
                    className={`mt-1 w-1.5 h-1.5 rounded-full ${
                      isSelected
                        ? 'bg-[#FDF8F3]'
                        : level === 0
                          ? 'bg-transparent'
                          : level === 1
                            ? 'bg-[#6D4730]'
                            : level === 2
                              ? 'bg-[#8B5E3C]'
                              : level === 3
                                ? 'bg-[#C69367]'
                                : 'bg-[#F0CCA6]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Streak Counters */}
        <div className={`flex flex-row sm:flex-col justify-between gap-2.5 ${expanded ? 'lg:col-span-4' : 'sm:col-span-4'}`}>
          <div className="inset-well p-3.5 flex-1 flex flex-col justify-center">
            <div className="flex items-center gap-1.5 text-[11px] text-[#A99A8D] mb-1">
              <Flame className="w-3.5 h-3.5 text-[#C69367]" />
              Current streak
            </div>
            <div className="font-mono-num text-3xl font-semibold text-[#F5EDE5] leading-none flex items-baseline gap-1.5">
              <span>{streaks.currentStreak}</span>
              <span className="text-xs font-sans font-normal text-[#A99A8D]">days</span>
            </div>
          </div>
          <div className="inset-well p-3.5 flex-1 flex flex-col justify-center">
            <div className="flex items-center gap-1.5 text-[11px] text-[#A99A8D] mb-1">
              <Trophy className="w-3.5 h-3.5 text-[#C69367]" />
              Longest streak
            </div>
            <div className="font-mono-num text-3xl font-semibold text-[#F5EDE5] leading-none flex items-baseline gap-1.5">
              <span>{streaks.longestStreak}</span>
              <span className="text-xs font-sans font-normal text-[#A99A8D]">days</span>
            </div>
          </div>
        </div>
      </div>

      {/* GitHub-style Activity Heatmap */}
      <div className="mt-4 pt-3.5 border-t border-[#49352B]/60">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span className="text-xs text-[#A99A8D]">
            {hoveredKey
              ? `${formatShortDate(hoveredKey)} · Intensity ${activityMap[hoveredKey] ?? 0}/4`
              : streaks.completedDaysThisMonth === 0 && streaks.longestStreak === 0
                ? 'No completed days yet'
                : `Activity heatmap · Last ${Math.round(heatmapDays / 7)} weeks`}
          </span>
          <div className="flex items-center gap-1 text-[10px] text-[#A99A8D]" aria-hidden="true">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className={`w-2.5 h-2.5 rounded-[3px] border ${HEATMAP_STYLES[lvl]}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
        <div className="inset-well p-3 overflow-x-auto custom-scroll">
          <div className="flex justify-between gap-1 min-w-max">
            {heatmapColumns.map((col, colIdx) => (
              <div key={colIdx} className="flex flex-col gap-1">
                {col.map((key) => {
                  const lvl = activityMap[key] ?? 0;
                  const isSelected = key === selectedDateKey;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedDateKey(key)}
                      onMouseEnter={() => setHoveredKey(key)}
                      onMouseLeave={() => setHoveredKey(null)}
                      aria-label={`${formatShortDate(key)}: activity ${lvl} of 4`}
                      className={`w-3.5 h-3.5 xl:w-4 xl:h-4 rounded-[4px] border transition-transform hover:scale-125 ${
                        HEATMAP_STYLES[lvl]
                      } ${isSelected ? 'ring-1 ring-[#F5EDE5]' : ''}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </BentoPanel>
  );
}
