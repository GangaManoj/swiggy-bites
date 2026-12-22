import React from 'react';
import { X, EyeOff, Ban, ThumbsDown, Flag } from 'lucide-react';
import { RankedBiteItem } from '../../types';

interface Props {
  bite: RankedBiteItem | null;
  onClose: () => void;
  onSelectReason: (reason: 'not_interested' | 'hide_restaurant' | 'fewer_like_this' | 'report') => void;
}

export const MoreOptionsSheet: React.FC<Props> = ({ bite, onClose, onSelectReason }) => {
  if (!bite) return null;

  const actions = [
    {
      reason: 'not_interested' as const,
      label: 'Not interested in this Bite',
      sub: 'Removes this dish from your feed',
      icon: EyeOff,
    },
    {
      reason: 'hide_restaurant' as const,
      label: `Hide ${bite.restaurant.restaurant_name}`,
      sub: 'Stop showing dishes from this restaurant',
      icon: Ban,
    },
    {
      reason: 'fewer_like_this' as const,
      label: `Show fewer ${bite.dish.cuisine} dishes`,
      sub: 'Adjusts your Campus Taste Graph score',
      icon: ThumbsDown,
    },
    {
      reason: 'report' as const,
      label: 'Report inappropriate content',
      sub: 'Logs a local prototype moderation event',
      icon: Flag,
      danger: true,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-[430px] bg-white rounded-t-3xl p-5 pb-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3 mb-2">
          <h3 className="text-base font-extrabold text-[#202020]">Tune Your Bites Feed</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close options"
            className="p-1.5 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          {actions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.reason}
                type="button"
                onClick={() => {
                  onSelectReason(act.reason);
                  onClose();
                }}
                className="w-full flex items-center gap-3 p-3 rounded-2xl hover:bg-zinc-50 text-left transition"
              >
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                    act.danger ? 'bg-red-50 text-red-600' : 'bg-zinc-100 text-zinc-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className={`text-sm font-bold ${act.danger ? 'text-red-600' : 'text-[#202020]'}`}>{act.label}</p>
                  <p className="text-xs text-zinc-500">{act.sub}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
