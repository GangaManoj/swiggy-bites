import React from 'react';
import { RotateCcw } from 'lucide-react';
import { BiteFilterState } from '../../types';

interface Props {
  filters: BiteFilterState;
  onChange: (next: Partial<BiteFilterState>) => void;
  onReset: () => void;
  onFilterEvent: (label: string, added: boolean) => void;
}

export const IntentChips: React.FC<Props> = ({ filters, onChange, onReset, onFilterEvent }) => {
  const chips: Array<{
    id: string;
    label: string;
    active: boolean;
    toggle: () => void;
  }> = [
    {
      id: 'under-100',
      label: 'Under ₹100',
      active: filters.maxBudget === 100,
      toggle: () => {
        const next = filters.maxBudget === 100 ? null : 100;
        onChange({ maxBudget: next, competitionPreset: false });
        onFilterEvent('Under ₹100', next !== null);
      },
    },
    {
      id: 'under-150',
      label: 'Under ₹150',
      active: filters.maxBudget === 150,
      toggle: () => {
        const next = filters.maxBudget === 150 ? null : 150;
        onChange({ maxBudget: next, competitionPreset: false });
        onFilterEvent('Under ₹150', next !== null);
      },
    },
    {
      id: 'under-200',
      label: 'Under ₹200',
      active: filters.maxBudget === 200,
      toggle: () => {
        const next = filters.maxBudget === 200 ? null : 200;
        onChange({ maxBudget: next, competitionPreset: false });
        onFilterEvent('Under ₹200', next !== null);
      },
    },
    {
      id: 'under-25m',
      label: 'Under 25 Min',
      active: filters.maxEta === 25,
      toggle: () => {
        const next = filters.maxEta === 25 ? null : 25;
        onChange({ maxEta: next, competitionPreset: false });
        onFilterEvent('Under 25 Min', next !== null);
      },
    },
    {
      id: 'late-night',
      label: 'Late Night',
      active: filters.lateNight,
      toggle: () => {
        const next = !filters.lateNight;
        onChange({ lateNight: next, competitionPreset: false });
        onFilterEvent('Late Night', next);
      },
    },
    {
      id: 'veg',
      label: 'Vegetarian',
      active: filters.dietary === 'veg',
      toggle: () => {
        const next = filters.dietary === 'veg' ? null : 'veg';
        onChange({ dietary: next, competitionPreset: false });
        onFilterEvent('Vegetarian', next !== null);
      },
    },
    {
      id: 'protein',
      label: 'Protein Mode',
      active: filters.proteinMode,
      toggle: () => {
        const next = !filters.proteinMode;
        onChange({ proteinMode: next, competitionPreset: false });
        onFilterEvent('Protein Mode', next);
      },
    },
    {
      id: 'exam-night',
      label: 'Exam Night',
      active: filters.examNight,
      toggle: () => {
        const next = !filters.examNight;
        onChange({ examNight: next, competitionPreset: false });
        onFilterEvent('Exam Night', next);
      },
    },
    {
      id: 'match-night',
      label: 'Match Night',
      active: filters.matchNight,
      toggle: () => {
        const next = !filters.matchNight;
        onChange({ matchNight: next, competitionPreset: false });
        onFilterEvent('Match Night', next);
      },
    },
    {
      id: 'sweet',
      label: 'Sweet Cravings',
      active: filters.sweetMode,
      toggle: () => {
        const next = !filters.sweetMode;
        onChange({ sweetMode: next, competitionPreset: false });
        onFilterEvent('Sweet Cravings', next);
      },
    },
  ];

  const hasAny = chips.some((c) => c.active) || Boolean(filters.searchQuery);

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 px-3">
      {hasAny && (
        <button
          type="button"
          onClick={onReset}
          className="shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-[11px] font-bold border border-white/25 hover:bg-white/30 transition"
        >
          <RotateCcw className="w-3 h-3" />
          Reset
        </button>
      )}
      {chips.map((chip) => (
        <button
          key={chip.id}
          type="button"
          onClick={chip.toggle}
          className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border transition whitespace-nowrap ${
            chip.active
              ? 'bg-[#FC8019] border-[#FC8019] text-white shadow-md shadow-[#FC8019]/30'
              : 'bg-black/45 border-white/20 text-white/90 backdrop-blur-md hover:bg-black/65'
          }`}
        >
          {chip.label}
        </button>
      ))}
    </div>
  );
};
