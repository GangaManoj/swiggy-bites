import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Star, MapPin, Store, CalendarCheck } from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';
import { RankedBiteItem } from '../types';

export const DineoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { customerId, campusId, showToast } = useApp();
  const [dineoutBites, setDineoutBites] = useState<RankedBiteItem[]>([]);
  const [bookedId, setBookedId] = useState<string | null>(null);

  useEffect(() => {
    api
      .getBitesFeed({
        customerId,
        campusId,
        dineoutOnly: true,
        filters: {
          maxBudget: null,
          maxEta: null,
          dietary: null,
          proteinMode: false,
          lateNight: false,
          examNight: false,
          matchNight: false,
          sweetMode: false,
          trendingOnly: false,
          searchQuery: '',
          competitionPreset: false,
        },
      })
      .then((res) => setDineoutBites(res.items || []))
      .catch(() => {});
  }, [customerId, campusId]);

  return (
    <div className="flex-1 overflow-y-auto bg-[#101010] text-white pb-6 no-scrollbar">
      <header className="px-4 pt-4 pb-3 border-b border-white/10 sticky top-0 bg-[#101010]/95 backdrop-blur-md z-20">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FC8019] flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> Secondary Discovery · Swiggy Dineout
            </span>
            <h1 className="text-lg font-black">Dineout Bites</h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/bites')}
            className="text-xs font-bold px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20"
          >
            Delivery Bites →
          </button>
        </div>
      </header>

      <div className="p-4 space-y-4">
        {dineoutBites.map((bite) => (
          <div
            key={bite.bite_id}
            className="relative h-[420px] rounded-3xl overflow-hidden border border-white/15 bg-zinc-900 shadow-xl"
          >
            <img
              src={bite.poster_url || bite.dish.image_url || '/media/dishes/chicken-biryani.jpg'}
              alt={bite.restaurant.restaurant_name}
              className="absolute inset-0 w-full h-full object-cover animate-food-fallback"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/20" />

            <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[11px] font-bold border border-white/15">
                {bite.restaurant.dineout_offer || 'Student Dineout Offer (Simulated)'}
              </span>
              <span className="px-2 py-1 rounded-full bg-[#16845B] text-white text-[11px] font-bold flex items-center gap-1">
                <Star className="w-3 h-3 fill-white" /> {bite.restaurant.rating?.toFixed(1)}
              </span>
            </div>

            <div className="absolute bottom-4 left-4 right-4 space-y-2">
              <h2 className="text-xl font-black">{bite.restaurant.restaurant_name}</h2>
              <p className="text-xs text-zinc-200">{bite.caption}</p>
              <div className="flex items-center gap-3 text-xs text-zinc-300 font-semibold">
                <span>{bite.restaurant.cuisine}</span>
                <span>·</span>
                <span>₹{bite.restaurant.cost_for_two ?? 400} for two</span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="w-3 h-3 text-[#FC8019]" /> {bite.restaurant.distance_km ?? 1.8} km
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => navigate(`/restaurant/${bite.restaurant_id}`)}
                  className="py-2.5 rounded-xl bg-white/15 border border-white/25 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Store className="w-3.5 h-3.5" /> View Restaurant
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBookedId(bite.bite_id);
                    showToast(`Demo table held at ${bite.restaurant.restaurant_name} (No real booking made)`);
                  }}
                  className="py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E85D04] text-xs font-extrabold flex items-center justify-center gap-1.5"
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  {bookedId === bite.bite_id ? 'Demo Table Held' : 'Book Demo Table'}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
