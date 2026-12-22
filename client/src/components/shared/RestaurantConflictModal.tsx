import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useApp } from '../../stores/appStore';

export const RestaurantConflictModal: React.FC = () => {
  const { pendingConflict, setPendingConflict, confirmReplaceCart } = useApp();

  if (!pendingConflict) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-[360px] bg-white rounded-3xl p-5 shadow-2xl">
        <div className="flex items-center gap-2.5 text-[#E85D04] mb-2">
          <AlertTriangle className="w-5 h-5" />
          <h3 className="text-base font-bold text-[#202020]">Replace cart items?</h3>
        </div>
        <p className="text-sm text-zinc-600 leading-relaxed">
          Your cart already has items from <span className="font-semibold text-[#202020]">{pendingConflict.currentRestaurantName}</span>.
          Do you want to clear your cart and add from <span className="font-semibold text-[#202020]">{pendingConflict.newRestaurantName}</span>?
        </p>
        <div className="grid grid-cols-2 gap-2.5 mt-5">
          <button
            type="button"
            onClick={() => setPendingConflict(null)}
            className="py-2.5 rounded-xl border border-zinc-200 text-sm font-bold text-zinc-700 hover:bg-zinc-50"
          >
            Keep Existing
          </button>
          <button
            type="button"
            onClick={confirmReplaceCart}
            className="py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E85D04] text-sm font-bold text-white"
          >
            Replace Cart
          </button>
        </div>
      </div>
    </div>
  );
};
