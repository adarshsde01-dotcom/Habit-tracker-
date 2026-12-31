import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Trophy } from 'lucide-react';
import { WorkoutItem } from '../../types/habit';
import { computeWorkoutAnalytics } from '../../utils/workoutAnalytics';

interface WorkoutAnalyticsViewProps {
  workouts: WorkoutItem[];
  referenceDateKey: string;
}

export function WorkoutAnalyticsView({
  workouts,
  referenceDateKey,
}: WorkoutAnalyticsViewProps) {
  const [timeframe, setTimeframe] = useState<'weekly' | 'monthly'>('weekly');
  const [metric, setMetric] = useState<'minutes' | 'calories' | 'distanceKm'>('minutes');

  const analytics = useMemo(
    () => computeWorkoutAnalytics(workouts, referenceDateKey),
    [workouts, referenceDateKey]
  );

  const series = timeframe === 'weekly' ? analytics.weeklySeries : analytics.monthlySeries;

  const metricLabel =
    metric === 'minutes' ? 'Duration (min)' : metric === 'calories' ? 'Calories (kcal)' : 'Distance (km)';
  const metricUnit = metric === 'minutes' ? 'min' : metric === 'calories' ? 'kcal' : 'km';

  return (
    <div className="space-y-4">
      {/* KPI summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="inset-well p-4">
          <span className="text-[11px] text-[#A99A8D] block">Weekly duration</span>
          <p className="font-mono-num text-xl font-semibold text-[#F5EDE5] mt-1 tabular-nums">
            {analytics.weeklyMinutes} <span className="text-xs font-normal text-[#A99A8D]">min</span>
          </p>
          <span className="text-[11px] text-[#C69367] tabular-nums">
            {analytics.weeklyCompleted.length} sessions · {analytics.weeklyCalories.toLocaleString()} kcal
          </span>
        </div>
        <div className="inset-well p-4">
          <span className="text-[11px] text-[#A99A8D] block">Monthly duration</span>
          <p className="font-mono-num text-xl font-semibold text-[#F5EDE5] mt-1 tabular-nums">
            {analytics.monthlyMinutes} <span className="text-xs font-normal text-[#A99A8D]">min</span>
          </p>
          <span className="text-[11px] text-[#C69367] tabular-nums">
            {analytics.monthlyCompleted.length} sessions · {analytics.monthlyCalories.toLocaleString()} kcal
          </span>
        </div>
        <div className="inset-well p-4">
          <span className="text-[11px] text-[#A99A8D] block">Workout frequency</span>
          <p className="font-mono-num text-xl font-semibold text-[#F5EDE5] mt-1 tabular-nums">
            {analytics.weeklyActiveDays}/7 <span className="text-xs font-normal text-[#A99A8D]">days</span>
          </p>
          <span className="text-[11px] text-[#A99A8D] tabular-nums">
            {analytics.monthlyActiveDays} active days this month
          </span>
        </div>
        <div className="inset-well p-4">
          <span className="text-[11px] text-[#A99A8D] block">Activity streak</span>
          <p className="font-mono-num text-xl font-semibold text-[#C69367] mt-1 tabular-nums flex items-baseline gap-1.5">
            <span>{analytics.streak}</span>
            <span className="text-xs font-normal text-[#A99A8D]">
              {analytics.streak === 1 ? 'day' : 'days'}
            </span>
          </p>
          <span className="text-[11px] text-[#A99A8D] tabular-nums">
            {analytics.totalDurationAll.toLocaleString()} min total logged
          </span>
        </div>
      </div>

      {/* Main Weekly / Monthly chart */}
      <div className="inset-well p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="inline-flex p-0.5 rounded-lg bg-[#140E0B] border border-[#3E2B21]">
              {(['weekly', 'monthly'] as const).map((tf) => (
                <button
                  key={tf}
                  type="button"
                  onClick={() => setTimeframe(tf)}
                  className={`px-3 py-1 rounded-md text-[11px] font-medium capitalize transition-colors ${
                    timeframe === tf ? 'bg-[#3C281E] text-[#F5EDE5]' : 'text-[#A99A8D] hover:text-[#F5EDE5]'
                  }`}
                >
                  {tf === 'weekly' ? '7 Days' : '30 Days'}
                </button>
              ))}
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-[#140E0B] border border-[#3E2B21]">
              {(
                [
                  { id: 'minutes', label: 'Minutes' },
                  { id: 'calories', label: 'Calories' },
                  { id: 'distanceKm', label: 'Distance' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetric(m.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                    metric === m.id ? 'bg-[#3C281E] text-[#F5EDE5]' : 'text-[#A99A8D] hover:text-[#F5EDE5]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <span className="font-mono-num text-xs text-[#C69367]">{metricLabel}</span>
        </div>

        <div className="h-60">
          {workouts.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <div className="w-10 h-10 rounded-xl bg-[#1E1510] border border-[#49352B] flex items-center justify-center mb-3 text-[#C69367]">
                <BarChart3 className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-[#F5EDE5]">No workout analytics yet</p>
              <p className="text-xs text-[#A99A8D] mt-1">
                Log your first workout to track duration, calories, and distance.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(169,154,141,0.1)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#A99A8D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  interval={timeframe === 'monthly' ? 4 : 0}
                />
                <YAxis
                  tick={{ fill: '#A99A8D', fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(139,94,60,0.12)' }}
                  contentStyle={{
                    backgroundColor: '#1E1510',
                    borderColor: '#6E4B38',
                    borderRadius: 10,
                    color: '#F5EDE5',
                    fontSize: 12,
                  }}
                  formatter={(value: unknown) => [`${value} ${metricUnit}`, metricLabel]}
                />
                <Bar
                  dataKey={metric}
                  fill="#C69367"
                  radius={[5, 5, 2, 2]}
                  maxBarSize={timeframe === 'weekly' ? 36 : 16}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Category distribution + Personal Records */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="inset-well p-4 space-y-3">
          <div className="flex items-baseline justify-between">
            <h3 className="font-display text-lg font-semibold text-[#F5EDE5]">Category distribution</h3>
            <span className="font-mono-num text-[11px] text-[#A99A8D]">
              {analytics.totalCompleted} completed
            </span>
          </div>
          {analytics.categoryDistribution.length === 0 ? (
            <p className="text-xs text-[#A99A8D] py-4">Complete sessions to view category distribution.</p>
          ) : (
            <div className="space-y-2.5">
              {analytics.categoryDistribution.map((row) => (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#F5EDE5] truncate">{row.category}</span>
                    <span className="font-mono-num text-[11px] text-[#A99A8D] tabular-nums shrink-0">
                      {row.sessions} · {row.minutes}m · {row.percent}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#140E0B] overflow-hidden border border-[#3A2920]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#6E442C] to-[#C69367] transition-all duration-500"
                      style={{ width: `${Math.max(4, row.percent)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="inset-well p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#C69367]" />
            <h3 className="font-display text-lg font-semibold text-[#F5EDE5]">Personal records</h3>
          </div>
          {analytics.records.length === 0 ? (
            <p className="text-xs text-[#A99A8D] py-4">Log lifts, cardio distances, or sessions to unlock PRs.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {analytics.records.map((rec) => (
                <div key={rec.label} className="task-plank rounded-xl p-3.5">
                  <span className="text-[11px] text-[#A99A8D] block">{rec.label}</span>
                  <p className="font-mono-num text-lg font-semibold text-[#F5EDE5] mt-1 tabular-nums">
                    {rec.value}
                  </p>
                  <p className="text-[11px] text-[#C69367] mt-0.5 truncate">{rec.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
