import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../stores/appStore';
import { SelectedCustomisation } from '../../types';
import { VegNonVegIcon } from './VegNonVegIcon';

export const CustomisationModal: React.FC = () => {
  const { pendingCustomisation, setPendingCustomisation, handleAddToCart } = useApp();
  const [selected, setSelected] = useState<Record<string, SelectedCustomisation[]>>({});

  useEffect(() => {
    if (!pendingCustomisation) return;
    const init: Record<string, SelectedCustomisation[]> = {};
    for (const grp of pendingCustomisation.customisation_schema.groups) {
      if (grp.required && grp.options.length > 0) {
        const first = grp.options[0];
        init[grp.id] = [{ groupId: grp.id, optionId: first.id, label: first.label, priceDelta: first.priceDelta }];
      } else {
        init[grp.id] = [];
      }
    }
    setSelected(init);
  }, [pendingCustomisation]);

  if (!pendingCustomisation) return null;

  const groups = pendingCustomisation.customisation_schema.groups;
  const allSelected = Object.values(selected).flat();
  const totalDelta = allSelected.reduce((sum, s) => sum + s.priceDelta, 0);
  const finalPrice = pendingCustomisation.price + totalDelta;

  const missingRequired = groups.some((g) => g.required && (!selected[g.id] || selected[g.id].length === 0));

  const toggleOption = (groupId: string, maxSelect: number, opt: { id: string; label: string; priceDelta: number }) => {
    setSelected((prev) => {
      const curr = prev[groupId] || [];
      const exists = curr.some((c) => c.optionId === opt.id);
      if (maxSelect === 1) {
        return {
          ...prev,
          [groupId]: [{ groupId, optionId: opt.id, label: opt.label, priceDelta: opt.priceDelta }],
        };
      }
      if (exists) {
        return { ...prev, [groupId]: curr.filter((c) => c.optionId !== opt.id) };
      }
      if (curr.length >= maxSelect) {
        return {
          ...prev,
          [groupId]: [...curr.slice(1), { groupId, optionId: opt.id, label: opt.label, priceDelta: opt.priceDelta }],
        };
      }
      return {
        ...prev,
        [groupId]: [...curr, { groupId, optionId: opt.id, label: opt.label, priceDelta: opt.priceDelta }],
      };
    });
  };

  const onConfirm = async () => {
    if (missingRequired) return;
    const ok = await handleAddToCart({
      dishId: pendingCustomisation.dish_id,
      dishName: pendingCustomisation.dish_name,
      price: finalPrice,
      dietaryType: pendingCustomisation.dietary_type,
      requiresCustomisation: false,
      selectedOptions: allSelected,
      biteId: pendingCustomisation.bite_id,
      restaurantId: pendingCustomisation.restaurant_id,
    });
    if (ok) setPendingCustomisation(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]">
      <div className="w-full max-w-[430px] bg-white rounded-t-3xl p-5 pb-6 shadow-2xl max-h-[82dvh] flex flex-col">
        <div className="flex items-start justify-between border-b border-zinc-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <VegNonVegIcon type={pendingCustomisation.dietary_type} />
              <span className="text-xs font-semibold uppercase tracking-wide text-[#FC8019]">Customise Bite</span>
            </div>
            <h3 className="text-lg font-bold text-[#202020] mt-0.5">{pendingCustomisation.dish_name}</h3>
          </div>
          <button
            onClick={() => setPendingCustomisation(null)}
            aria-label="Close customisation"
            className="p-1.5 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto py-3 space-y-4 flex-1">
          {groups.map((grp) => (
            <div key={grp.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#202020]">{grp.title}</h4>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                  {grp.required ? 'Required' : `Optional (up to ${grp.maxSelect})`}
                </span>
              </div>
              <div className="space-y-1.5">
                {grp.options.map((opt) => {
                  const active = (selected[grp.id] || []).some((s) => s.optionId === opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleOption(grp.id, grp.maxSelect, opt)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition ${
                        active
                          ? 'border-[#FC8019] bg-[#FFF8F1] text-[#202020]'
                          : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                      }`}
                    >
                      <span className="text-sm font-medium">{opt.label}</span>
                      <span className="text-xs font-bold text-[#202020]">
                        {opt.priceDelta > 0 ? `+₹${opt.priceDelta}` : 'Included'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={missingRequired}
          onClick={onConfirm}
          className="mt-3 w-full py-3.5 rounded-2xl bg-[#FC8019] hover:bg-[#E85D04] disabled:opacity-50 text-white font-bold text-sm shadow-lg shadow-[#FC8019]/25 transition"
        >
          Add Item · ₹{finalPrice}
        </button>
      </div>
    </div>
  );
};
