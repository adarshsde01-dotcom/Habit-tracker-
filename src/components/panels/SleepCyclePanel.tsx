import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Moon, Plus, Maximize2 } from 'lucide-react';
import { BentoPanel } from '../BentoPanel';
import { Modal } from '../Modal';
import { useHabitStore } from '../../context/HabitContext';
import { computeSleepStats, validateSleepInput } from '../../utils/metrics';
import { computeSleepDurationHours, formatShortDate } from '../../utils/dateUtils';

interface SleepCyclePanelProps {
  expanded?: boolean;
  onExpand?: () => void;
  className?: string;
}

export function SleepCyclePanel({ expanded = false, onExpand, className = '' }: SleepCyclePanelProps) {
  const { data, selectedDateKey, saveSleepLog } = useHabitStore();
  const [modalOpen, setModalOpen] = useState(false);

  const selectedLog = data.sleepLogs[selectedDateKey];
  const [logDate, setLogDate] = useState(selectedDateKey);
  const [bedtime, setBedtime] = useState(selectedLog?.bedtime ?? '23:00');
  const [wakeTime, setWakeTime] = useState(selectedLog?.wakeTime ?? '07:00');
  const [quality, setQuality] = useState(selectedLog?.quality ?? 4);
  const [notes, setNotes] = useState(selectedLog?.notes ?? '');
  const [formError, setFormError] = useState<string | null>(null);

  const stats = useMemo(
    () => computeSleepStats(data.sleepLogs, selectedDateKey, data.settings.sleepGoalHours),
    [data.sleepLogs, selectedDateKey, data.settings.sleepGoalHours]
  );

  const recentHistory = useMemo(
    () =>
      Object.values(data.sleepLogs)
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
        .slice(0, 12),
    [data.sleepLogs]
  );

  const openModal = () => {
    const existing = data.sleepLogs[selectedDateKey];
    setLogDate(selectedDateKey);
    setBedtime(existing?.bedtime ?? '23:00');
    setWakeTime(existing?.wakeTime ?? '07:00');
    setQuality(existing?.quality ?? 4);
    setNotes(existing?.notes ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = validateSleepInput({ dateKey: logDate, bedtime, wakeTime, quality, notes });
    if (!res.ok) {
      setFormError(res.error);
      return;
    }
    await saveSleepLog(res.value);
    setModalOpen(false);
  };

  const previewDuration = computeSleepDurationHours(bedtime, wakeTime);

  return (
    <BentoPanel
      id="section-sleep-cycle"
      ariaLabel="Sleep Cycle Graph"
      className={`p-5 sm:p-6 ${className}`}
    >
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[#F5EDE5] leading-tight">
            Sleep Cycle
          </h2>
          <p className="text-xs text-[#A99A8D] mt-1 tabular-nums">
            Avg {stats.avgHours || '—'}h · Consistency {stats.consistency}%
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!expanded && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label="Open full Sleep view"
              className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={openModal}
            className="btn-espresso inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-[#C69367]" />
            {selectedLog ? 'Edit sleep' : 'Log sleep'}
          </button>
        </div>
      </div>

      {/* Selected night readout strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
        <div className="inset-well px-3 py-2.5">
          <p className="text-[10px] text-[#A99A8D]">Duration</p>
          <p className="font-mono-num text-base font-semibold text-[#F5EDE5] mt-0.5">
            {selectedLog ? `${selectedLog.durationHours}h` : '—'}
          </p>
        </div>
        <div className="inset-well px-3 py-2.5">
          <p className="text-[10px] text-[#A99A8D]">Bedtime</p>
          <p className="font-mono-num text-base font-semibold text-[#F5EDE5] mt-0.5">
            {selectedLog ? selectedLog.bedtime : '—'}
          </p>
        </div>
        <div className="inset-well px-3 py-2.5">
          <p className="text-[10px] text-[#A99A8D]">Wake-up</p>
          <p className="font-mono-num text-base font-semibold text-[#F5EDE5] mt-0.5">
            {selectedLog ? selectedLog.wakeTime : '—'}
          </p>
        </div>
        <div className="inset-well px-3 py-2.5">
          <p className="text-[10px] text-[#A99A8D]">Quality</p>
          <p className="font-mono-num text-base font-semibold text-[#C69367] mt-0.5">
            {selectedLog ? `${selectedLog.quality}/5` : '—'}
          </p>
        </div>
      </div>

      {/* Weekly Sleep Area Graph */}
      <div className={`inset-well p-3 ${expanded ? 'h-72' : 'h-[168px]'}`}>
        {Object.keys(data.sleepLogs).length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4">
            <div className="w-10 h-10 rounded-xl bg-[#1E1510] border border-[#49352B] flex items-center justify-center mb-2.5 text-[#C69367]">
              <Moon className="w-5 h-5" />
            </div>
            <p className="text-sm font-medium text-[#F5EDE5]">No sleep recorded</p>
            <p className="text-xs text-[#A99A8D] mt-1">
              Log your first night to view your sleep cycle.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.series} margin={{ top: 10, right: 10, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="sleepBronzeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C69367" stopOpacity={0.55} />
                  <stop offset="95%" stopColor="#4B2E23" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(169,154,141,0.12)" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#A99A8D', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 11]}
                tick={{ fill: '#A99A8D', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine
                y={data.settings.sleepGoalHours}
                stroke="#8B5E3C"
                strokeDasharray="4 4"
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1E1510',
                  borderColor: '#6E4B38',
                  borderRadius: 12,
                  color: '#F5EDE5',
                  fontSize: 12,
                }}
                formatter={(value: unknown) => [`${value} hrs`, 'Sleep']}
              />
              <Area
                type="monotone"
                dataKey="hours"
                stroke="#CFA074"
                strokeWidth={2.5}
                fill="url(#sleepBronzeGrad)"
                activeDot={{ r: 5, fill: '#F5EDE5', stroke: '#8B5E3C', strokeWidth: 2 }}
                animationDuration={500}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Expanded History Table */}
      {expanded && (
        <div className="mt-5">
          <h3 className="font-display text-xl text-[#F5EDE5] mb-3">Recent nights</h3>
          {recentHistory.length === 0 ? (
            <p className="text-xs text-[#A99A8D]">No sleep logs recorded yet.</p>
          ) : (
            <div className="inset-well overflow-x-auto custom-scroll">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#49352B]/60 text-[#A99A8D]">
                    <th className="px-4 py-2.5 font-medium">Date</th>
                    <th className="px-4 py-2.5 font-medium">Bedtime</th>
                    <th className="px-4 py-2.5 font-medium">Wake-up</th>
                    <th className="px-4 py-2.5 font-medium text-right">Duration</th>
                    <th className="px-4 py-2.5 font-medium text-right">Quality</th>
                    <th className="px-4 py-2.5 font-medium">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#49352B]/40">
                  {recentHistory.map((log) => (
                    <tr key={log.dateKey} className="hover:bg-[#2A1E17]/60">
                      <td className="px-4 py-2.5 text-[#F5EDE5] whitespace-nowrap">
                        {formatShortDate(log.dateKey)}
                      </td>
                      <td className="px-4 py-2.5 font-mono-num text-[#A99A8D]">{log.bedtime}</td>
                      <td className="px-4 py-2.5 font-mono-num text-[#A99A8D]">{log.wakeTime}</td>
                      <td className="px-4 py-2.5 font-mono-num text-right text-[#F5EDE5]">
                        {log.durationHours}h
                      </td>
                      <td className="px-4 py-2.5 font-mono-num text-right text-[#C69367]">
                        {log.quality}/5
                      </td>
                      <td className="px-4 py-2.5 text-[#A99A8D] max-w-[240px] truncate">
                        {log.notes || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log sleep cycle"
        subtitle="Duration is calculated automatically from bedtime and wake-up time."
      >
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          {formError && (
            <p className="text-xs text-[#F2B1A4] bg-[#4A221A]/60 border border-[#8B4739]/60 rounded-lg px-3 py-2">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="sleep-date" className="block text-xs text-[#A99A8D] mb-1.5">
                Date
              </label>
              <input
                id="sleep-date"
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="espresso-input px-3 py-2 text-xs font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="sleep-bed" className="block text-xs text-[#A99A8D] mb-1.5">
                Bedtime
              </label>
              <input
                id="sleep-bed"
                type="time"
                value={bedtime}
                onChange={(e) => setBedtime(e.target.value)}
                className="espresso-input px-3 py-2 text-xs font-mono-num"
              />
            </div>
            <div>
              <label htmlFor="sleep-wake" className="block text-xs text-[#A99A8D] mb-1.5">
                Wake-up time
              </label>
              <input
                id="sleep-wake"
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="espresso-input px-3 py-2 text-xs font-mono-num"
              />
            </div>
          </div>

          <div className="inset-well px-4 py-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs text-[#A99A8D]">
              <Moon className="w-3.5 h-3.5 text-[#C69367]" />
              Estimated duration
            </span>
            <span className="font-mono-num text-base font-semibold text-[#F5EDE5]">
              {previewDuration} hrs
            </span>
          </div>

          <div>
            <span className="block text-xs text-[#A99A8D] mb-1.5">Sleep quality (1–5)</span>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setQuality(score)}
                  aria-pressed={quality === score}
                  className={`py-2 rounded-xl text-xs font-mono-num font-medium transition-all ${
                    quality === score ? 'btn-bronze' : 'btn-espresso'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="sleep-notes" className="block text-xs text-[#A99A8D] mb-1.5">
              Notes (optional)
            </label>
            <input
              id="sleep-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={240}
              placeholder="e.g., Calm wind-down, no caffeine after 2 PM"
              className="espresso-input px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-espresso px-4 py-2 rounded-xl text-xs font-medium"
            >
              Cancel
            </button>
            <button type="submit" className="btn-bronze px-5 py-2 rounded-xl text-xs font-medium">
              Save sleep log
            </button>
          </div>
        </form>
      </Modal>
    </BentoPanel>
  );
}
