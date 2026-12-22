import React from 'react';
import { X, Sparkles, CheckCircle2 } from 'lucide-react';
import { RankedBiteItem } from '../../types';

interface Props {
  bite: RankedBiteItem | null;
  onClose: () => void;
}

export const WhyThisBiteSheet: React.FC<Props> = ({ bite, onClose }) => {
  if (!bite) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-[430px] bg-white rounded-t-3xl p-5 pb-6 shadow-2xl max-h-[82dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-zinc-100 pb-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FC8019]">
              <Sparkles className="w-3.5 h-3.5" />
              Campus Taste Graph Explanation
            </div>
            <h3 className="text-lg font-extrabold text-[#202020] mt-0.5">Why {bite.dish.dish_name}?</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close explanation"
            className="p-1.5 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto py-3 space-y-4">
          <div className="flex items-center justify-between bg-[#FFF8F1] border border-[#FC8019]/20 rounded-2xl px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-zinc-600">Composite Bite Score</p>
              <p className="text-[11px] text-zinc-500">Renormalised across available SQL signals</p>
            </div>
            <span className="text-2xl font-black text-[#FC8019]">{(bite.bite_score * 100).toFixed(0)}/100</span>
          </div>

          {bite.explanations.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Key Signals</p>
              {bite.explanations.map((exp, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-[#202020] font-medium">
                  <CheckCircle2 className="w-4 h-4 text-[#16845B] shrink-0 mt-0.5" />
                  <span>{exp}</span>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider">7-Signal Weight Breakdown</p>
            {bite.score_breakdown.map((comp) => (
              <div key={comp.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#202020]">
                    {comp.label}{' '}
                    <span className="text-[10px] text-zinc-400">
                      (base {Math.round(comp.baseWeight * 100)}% → eff {Math.round(comp.effectiveWeight * 100)}%)
                    </span>
                  </span>
                  <span className="font-bold text-zinc-700">
                    {comp.available && comp.rawScore !== null ? `${Math.round(comp.rawScore * 100)}%` : 'Unavailable'}
                  </span>
                </div>
                <div className="h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${comp.available ? 'bg-[#FC8019]' : 'bg-zinc-300'}`}
                    style={{ width: `${comp.available && comp.rawScore !== null ? comp.rawScore * 100 : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-zinc-500 border-t border-zinc-100 pt-2">
            Delivery Method: <span className="font-semibold text-zinc-700">{bite.delivery.source_label}</span> — {bite.delivery.method_note}
          </p>
        </div>
      </div>
    </div>
  );
};
