import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Share2, Plus, Clock } from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';
import { VegNonVegIcon } from '../components/shared/VegNonVegIcon';

export const GroupBitesPage: React.FC = () => {
  const navigate = useNavigate();
  const { campusId, handleAddToCart, showToast } = useApp();
  const [groupSize, setGroupSize] = useState(5);
  const [maxBudget, setMaxBudget] = useState<number | null>(null);
  const [combos, setCombos] = useState<any[]>([]);

  useEffect(() => {
    api
      .getGroupCombos({ campusId, groupSize, maxBudget })
      .then((res) => setCombos(res.combos || []))
      .catch(() => {});
  }, [campusId, groupSize, maxBudget]);

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F8FA] pb-6 no-scrollbar">
      <header className="bg-white px-4 py-3 border-b border-zinc-100 flex items-center gap-2.5 sticky top-0 z-20">
        <button type="button" onClick={() => navigate(-1)} className="p-1.5 rounded-full bg-zinc-100">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-sm font-extrabold text-[#202020] flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#FC8019]" /> Group Bites &amp; Match Night
          </h1>
          <p className="text-[11px] text-zinc-500">Hostel room combos with per-person cost estimate</p>
        </div>
      </header>

      <div className="p-4 space-y-4">
        <div className="bg-white rounded-2xl border border-zinc-200 p-3.5 space-y-3">
          <div>
            <label className="text-xs font-extrabold text-[#202020]">Group Size: {groupSize} friends</label>
            <div className="flex gap-2 mt-1.5">
              {[2, 3, 4, 5, 6].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setGroupSize(n)}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-bold border ${
                    groupSize === n
                      ? 'bg-[#FC8019] border-[#FC8019] text-white'
                      : 'bg-zinc-50 border-zinc-200 text-zinc-700'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2">
            {[null, 500, 650].map((b) => (
              <button
                key={String(b)}
                type="button"
                onClick={() => setMaxBudget(b)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border ${
                  maxBudget === b
                    ? 'bg-[#202020] border-[#202020] text-white'
                    : 'bg-white border-zinc-200 text-zinc-700'
                }`}
              >
                {b === null ? 'Any Budget' : `Total <= ₹${b}`}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {combos.map((c) => (
            <div key={c.dish_id} className="bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm">
              <div className="h-36 relative bg-zinc-900">
                <img
                  src={c.image_url || '/media/dishes/match-night-combo.svg'}
                  alt={c.dish_name}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#FC8019] text-white text-[11px] font-extrabold">
                  ~₹{c.per_person_estimate}/person (before fees)
                </span>
              </div>
              <div className="p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <VegNonVegIcon type={c.dietary_type} />
                      <h2 className="text-sm font-extrabold text-[#202020]">{c.dish_name}</h2>
                    </div>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {c.restaurant_name} · Serves {c.serves} ·{' '}
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="w-3 h-3" /> {c.delivery?.estimated_delivery_minutes ?? 28}m
                      </span>
                    </p>
                  </div>
                  <span className="text-base font-black text-[#202020]">₹{c.price}</span>
                </div>
                <p className="text-xs text-zinc-600">{c.description}</p>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      handleAddToCart({
                        dishId: c.dish_id,
                        dishName: c.dish_name,
                        price: c.price,
                        dietaryType: c.dietary_type,
                        restaurantId: c.restaurant_id,
                      })
                    }
                    className="flex-1 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E85D04] text-white text-xs font-extrabold flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> ADD Combo
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      showToast(`Shared ${c.dish_name} (~₹${c.per_person_estimate}/person) group link (simulated)`)
                    }
                    className="px-3.5 py-2.5 rounded-xl border border-zinc-200 text-xs font-bold text-zinc-700 flex items-center gap-1"
                  >
                    <Share2 className="w-3.5 h-3.5" /> Split Link
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
