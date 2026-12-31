import React, { useState } from 'react';
import { Droplets, Minus, Plus, SlidersHorizontal, Maximize2 } from 'lucide-react';
import { BentoPanel } from '../BentoPanel';
import { Modal } from '../Modal';
import { useHabitStore } from '../../context/HabitContext';
import { calculateWaterPercentage } from '../../utils/metrics';
import { formatShortDate } from '../../utils/dateUtils';

interface WaterIntakePanelProps {
  expanded?: boolean;
  onExpand?: () => void;
  className?: string;
}

export function WaterIntakePanel({ expanded = false, onExpand, className = '' }: WaterIntakePanelProps) {
  const { data, selectedDateKey, adjustWater, setWaterGoal } = useHabitStore();
  const [goalOpen, setGoalOpen] = useState(false);

  const entry = data.waterLogs[selectedDateKey];
  const glasses = entry ? entry.glasses : 0;
  const goal = entry?.goal ?? data.settings.waterGoal;
  const percent = calculateWaterPercentage(glasses, goal);
  const [goalDraft, setGoalDraft] = useState(String(goal));

  const liters = (glasses * 0.25).toFixed(2);
  const goalLiters = (goal * 0.25).toFixed(2);

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalDraft);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 30) {
      await setWaterGoal(parsed);
      setGoalOpen(false);
    }
  };

  return (
    <BentoPanel
      id="section-water-intake"
      ariaLabel="Water Intake"
      className={`p-5 sm:p-6 ${className}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[#F5EDE5] leading-tight">
            Water Intake
          </h2>
          <p className="text-xs text-[#A99A8D] mt-1 tabular-nums">
            {formatShortDate(selectedDateKey)} · Goal {goal} glasses
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              setGoalDraft(String(goal));
              setGoalOpen(true);
            }}
            aria-label="Adjust daily water goal"
            className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
          {!expanded && onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label="Open full Hydration view"
              className="btn-subtle w-8 h-8 rounded-lg flex items-center justify-center"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Sculptural 3D Glass Water Vessel */}
      <div className="flex-1 flex flex-col items-center justify-center my-2">
        <div
          className={`relative inset-well flex items-center justify-center overflow-hidden ${
            expanded ? 'w-60 h-80 rounded-[32px]' : 'w-full max-w-[216px] h-[272px] rounded-[28px]'
          }`}
          data-testid="water-tank"
          data-percent={percent}
        >
          {/* Ambient lower caustics reflection */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 inset-x-6 h-8 rounded-full blur-xl opacity-40"
            style={{ background: percent > 0 ? '#67939B' : 'transparent' }}
          />
          {/* Cylindrical glass shell */}
          <div className="relative w-[76%] h-[86%] rounded-[28px] overflow-hidden border border-[#9E704D]/45 shadow-[inset_0_0_26px_rgba(0,0,0,0.68),0_14px_30px_-8px_rgba(0,0,0,0.88)] bg-gradient-to-r from-[#0C0807] via-[#1B130F] to-[#0B0706]">
            {/* Elliptical top glass lip */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 inset-x-0 h-5 rounded-b-[50%] border-b border-[#F5EDE5]/12 bg-gradient-to-b from-[#F5EDE5]/8 to-transparent z-20"
            />
            {/* Rising animated liquid body */}
            <div
              className={`absolute inset-x-0 bottom-0 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                percent === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
              style={{
                height: '100%',
                transform: `translateY(${100 - percent}%)`,
              }}
            >
              {/* Dual wave crest SVG */}
              <svg
                viewBox="0 0 240 24"
                preserveAspectRatio="none"
                className="absolute -top-4 left-0 w-[200%] h-5 water-wave-path opacity-90"
                aria-hidden="true"
              >
                <path
                  d="M0,12 C30,2 60,22 90,12 C120,2 150,22 180,12 C210,2 240,22 240,12 L240,24 L0,24 Z"
                  fill="#9BC0C4"
                  fillOpacity="0.6"
                />
              </svg>
              <svg
                viewBox="0 0 240 24"
                preserveAspectRatio="none"
                className="absolute -top-3 left-0 w-[200%] h-4 water-wave-path-slow"
                aria-hidden="true"
              >
                <path
                  d="M0,10 C35,20 75,0 120,10 C165,20 205,0 240,10 L240,24 L0,24 Z"
                  fill="#67939B"
                  fillOpacity="0.76"
                />
              </svg>

              {/* Main smoked mineral water column */}
              <div
                className="w-full h-full"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(148, 194, 202, 0.78) 0%, rgba(78, 125, 134, 0.84) 36%, rgba(44, 72, 78, 0.94) 76%, rgba(25, 40, 44, 0.98) 100%)',
                  boxShadow: 'inset 12px 0 20px rgba(255,255,255,0.09), inset -14px 0 22px rgba(0,0,0,0.42)',
                }}
              />
            </div>

            {/* Subtle glass depth specular highlight ribbon */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-4 left-2.5 w-2.5 rounded-full bg-gradient-to-b from-white/25 via-white/8 to-transparent z-10"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-5 right-2 w-1 rounded-full bg-gradient-to-b from-[#C69367]/35 via-transparent to-transparent z-10"
            />

            {/* Graduated cylinder markings */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-7 right-3 flex flex-col justify-between z-10">
              {[0, 1, 2, 3, 4].map((idx) => (
                <span key={idx} className="w-2.5 h-px bg-[#F5EDE5]/30" />
              ))}
            </div>

            {/* Central percentage readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-2 z-20">
              <span className="font-mono-num text-3xl font-semibold text-[#FDF8F3] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
                {percent}%
              </span>
              <span className="text-[11px] text-[#F5EDE5]/90 font-medium drop-shadow-[0_1px_5px_rgba(0,0,0,0.8)] mt-0.5 tabular-nums">
                {glasses} / {goal} glasses
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-[#A99A8D] mt-3 tabular-nums">
          {liters} L of {goalLiters} L daily target
          {percent >= 100 && <span className="text-[#C69367]"> · Goal reached</span>}
        </p>
      </div>

      {/* Expanded individual glass indicators */}
      {expanded && (
        <div className="inset-well p-4 my-4">
          <p className="text-xs text-[#A99A8D] mb-3">Individual glasses (250 ml each)</p>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: Math.max(goal, glasses) }).map((_, i) => {
              const filled = i < glasses;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => void adjustWater(selectedDateKey, i + 1 - glasses)}
                  aria-label={`Set water intake to ${i + 1} glasses`}
                  className={`w-10 h-11 rounded-xl flex items-center justify-center border transition-all duration-150 ${
                    filled
                      ? 'bg-[#3C666E]/80 border-[#8FB7BE]/60 text-[#F5EDE5] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'bg-[#17110D] border-[#49352B] text-[#6B5A4E] hover:border-[#8B5E3C]'
                  }`}
                >
                  <Droplets className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tactile +/- Controls */}
      <div className="grid grid-cols-2 gap-2.5 mt-3">
        <button
          type="button"
          onClick={() => void adjustWater(selectedDateKey, -1)}
          disabled={glasses <= 0}
          aria-label="Remove one glass of water"
          className="btn-espresso py-2.5 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:pointer-events-none"
        >
          <Minus className="w-3.5 h-3.5" />
          Remove
        </button>
        <button
          type="button"
          onClick={() => void adjustWater(selectedDateKey, 1)}
          aria-label="Add one glass of water"
          className="btn-bronze py-2.5 px-3 rounded-xl text-xs font-medium inline-flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" />
          Add glass
        </button>
      </div>

      <Modal
        open={goalOpen}
        onClose={() => setGoalOpen(false)}
        title="Daily water goal"
        subtitle="Each glass equals 250 ml."
      >
        <form onSubmit={(e) => void handleSaveGoal(e)} className="space-y-4">
          <div>
            <label htmlFor="water-goal-input" className="block text-xs text-[#A99A8D] mb-1.5">
              Target glasses per day (1–30)
            </label>
            <input
              id="water-goal-input"
              type="number"
              min={1}
              max={30}
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              className="espresso-input px-3.5 py-2.5 text-sm font-mono-num"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setGoalOpen(false)}
              className="btn-espresso px-4 py-2 rounded-xl text-xs font-medium"
            >
              Cancel
            </button>
            <button type="submit" className="btn-bronze px-5 py-2 rounded-xl text-xs font-medium">
              Save goal
            </button>
          </div>
        </form>
      </Modal>
    </BentoPanel>
  );
}
