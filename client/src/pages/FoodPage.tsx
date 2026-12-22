import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star, Clock, ChevronRight, UtensilsCrossed } from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';

export const FoodPage: React.FC = () => {
  const navigate = useNavigate();
  const { campusId, markDiscoveryEntered, logEvent, dataVersion } = useApp();

  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [maxEta, setMaxEta] = useState<number | null>(null);
  const [maxBudget, setMaxBudget] = useState<number | null>(null);

  useEffect(() => {
    markDiscoveryEntered('traditional');
  }, [markDiscoveryEntered]);

  useEffect(() => {
    setLoading(true);
    api
      .getRestaurants({ campusId, q: query, vegOnly, maxEta, maxBudget })
      .then((res) => setRestaurants(res.restaurants || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [campusId, query, vegOnly, maxEta, maxBudget, dataVersion]);

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F8FA] pb-4 no-scrollbar">
      <header className="bg-white px-4 pt-3 pb-3 border-b border-zinc-100 sticky top-0 z-20">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500">
              Mode A · Traditional Discovery
            </span>
            <h1 className="text-base font-black text-[#202020] flex items-center gap-1.5">
              <UtensilsCrossed className="w-4 h-4 text-[#FC8019]" />
              Restaurants Near Campus
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/bites')}
            className="text-xs font-bold text-[#FC8019] bg-[#FFF8F1] px-2.5 py-1 rounded-full border border-[#FC8019]/25"
          >
            Try Bites →
          </button>
        </div>

        <div className="mt-2.5 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search restaurant or dish..."
            className="w-full bg-zinc-100 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-[#202020] focus:outline-none focus:ring-2 focus:ring-[#FC8019]/40"
          />
        </div>

        <div className="flex items-center gap-1.5 mt-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              const next = !vegOnly;
              setVegOnly(next);
              logEvent(next ? 'filter_selected' : 'filter_removed', { mode: 'traditional', metadata: { filter: 'Veg' } });
            }}
            className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border ${
              vegOnly ? 'bg-[#16845B] border-[#16845B] text-white' : 'bg-white border-zinc-200 text-zinc-700'
            }`}
          >
            Pure Veg
          </button>
          <button
            type="button"
            onClick={() => {
              const next = maxBudget === 150 ? null : 150;
              setMaxBudget(next);
              logEvent(next ? 'filter_selected' : 'filter_removed', { mode: 'traditional', metadata: { filter: 'Under ₹150' } });
            }}
            className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border ${
              maxBudget === 150 ? 'bg-[#FC8019] border-[#FC8019] text-white' : 'bg-white border-zinc-200 text-zinc-700'
            }`}
          >
            Dishes Under ₹150
          </button>
          <button
            type="button"
            onClick={() => {
              const next = maxEta === 25 ? null : 25;
              setMaxEta(next);
              logEvent(next ? 'filter_selected' : 'filter_removed', { mode: 'traditional', metadata: { filter: 'Under 25 Min' } });
            }}
            className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border ${
              maxEta === 25 ? 'bg-[#FC8019] border-[#FC8019] text-white' : 'bg-white border-zinc-200 text-zinc-700'
            }`}
          >
            Under 25 Min
          </button>
        </div>
      </header>

      <div className="px-4 pt-3 space-y-3">
        <p className="text-[11px] text-zinc-500">
          Same SQL inventory, prices &amp; delivery estimates — restaurant-first browsing for fair TTFC / TTFR comparison.
        </p>

        {loading ? (
          <p className="text-xs text-zinc-500 py-8 text-center">Loading campus restaurants…</p>
        ) : restaurants.length === 0 ? (
          <p className="text-xs text-zinc-500 py-8 text-center">No restaurants match the selected filters.</p>
        ) : (
          restaurants.map((rest) => (
            <button
              key={rest.restaurant_id}
              type="button"
              onClick={() => {
                logEvent('restaurant_opened', {
                  restaurant_id: rest.restaurant_id,
                  mode: 'traditional',
                });
                navigate(`/restaurant/${rest.restaurant_id}?mode=traditional`);
              }}
              className="w-full bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-sm hover:border-[#FC8019] text-left flex transition"
            >
              <div className="w-28 h-28 bg-zinc-100 shrink-0 relative">
                <img
                  src={rest.image_url || '/media/dishes/chicken-biryani.jpg'}
                  alt={rest.restaurant_name}
                  className="w-full h-full object-cover"
                />
                {rest.student_reward && (
                  <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#16845B] text-white text-[9px] font-extrabold">
                    REWARD
                  </span>
                )}
              </div>
              <div className="p-3 flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-1">
                    <h2 className="text-sm font-extrabold text-[#202020] truncate">{rest.restaurant_name}</h2>
                    <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate">{rest.cuisine}</p>
                  <div className="flex items-center gap-2 mt-1 text-xs font-bold">
                    <span className="inline-flex items-center gap-0.5 text-[#16845B]">
                      <Star className="w-3 h-3 fill-[#16845B]" />
                      {rest.rating?.toFixed(1)}
                    </span>
                    <span className="text-zinc-300">·</span>
                    <span className="inline-flex items-center gap-1 text-zinc-700">
                      <Clock className="w-3 h-3 text-[#FC8019]" />
                      {rest.delivery?.estimated_delivery_minutes != null
                        ? `${rest.delivery.estimated_delivery_minutes} min`
                        : 'ETA N/A'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1 border-t border-zinc-100 mt-1.5">
                  <span>{rest.dish_count} dishes · From ₹{rest.starting_price}</span>
                  <span className="text-[#FC8019] font-bold">Open Menu</span>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};
