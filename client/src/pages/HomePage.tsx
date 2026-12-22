import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MapPin,
  Search,
  PlayCircle,
  Sparkles,
  ArrowRight,
  Clock,
  Users,
  BarChart3,
  Database,
  Play,
} from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const {
    campusId,
    campuses,
    switchCampus,
    customerId,
    customers,
    setFilters,
    setActiveBiteIndex,
    triggerCompetitionDemo,
  } = useApp();

  const [collections, setCollections] = useState<any[]>([]);
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    api
      .getCollections(campusId)
      .then((res) => setCollections(res.collections || []))
      .catch(() => {});
  }, [campusId]);

  const activeCampus = campuses.find((c) => c.campus_id === campusId);
  const activeCustomer = customers.find((c) => c.customer_id === customerId);

  const quickCravings = [
    { label: 'Biryani', img: '/media/dishes/chicken-biryani.jpg', query: 'biryani' },
    { label: 'Rolls', img: '/media/dishes/chicken-tikka-roll.jpg', query: 'roll' },
    { label: 'Momos', img: '/media/dishes/steamed-momos.jpg', query: 'momos' },
    { label: 'Noodles', img: '/media/dishes/veg-hakka-noodles.jpg', query: 'noodles' },
    { label: 'Pizza', img: '/media/dishes/paneer-pizza.svg', query: 'pizza' },
    { label: 'Maggi', img: '/media/dishes/masala-maggi.svg', query: 'maggi' },
    { label: 'Protein', img: '/media/dishes/grilled-chicken-bowl.svg', query: 'high-protein' },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    setFilters((prev) => ({ ...prev, searchQuery: searchInput.trim(), competitionPreset: false }));
    setActiveBiteIndex(0);
    navigate('/bites');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F8FA] pb-4 no-scrollbar">
      {/* Top Location & Profile Bar */}
      <header className="bg-white px-4 pt-3 pb-3 border-b border-zinc-100 sticky top-0 z-20">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#FFF8F1] border border-[#FC8019]/25 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-[#FC8019]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <select
                  aria-label="Select campus"
                  value={campusId}
                  onChange={(e) => switchCampus(e.target.value)}
                  className="text-sm font-extrabold text-[#202020] bg-transparent focus:outline-none cursor-pointer truncate max-w-[190px]"
                >
                  {campuses.map((c) => (
                    <option key={c.campus_id} value={c.campus_id}>
                      {c.campus_name} · {c.city}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-[11px] text-zinc-500 truncate">
                {activeCustomer?.anonymous_display_label || 'Student Profile'} · {activeCampus?.delivery_zone || 'ZONE_POWAI'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await triggerCompetitionDemo();
              navigate('/bites');
            }}
            className="shrink-0 px-2.5 py-1.5 rounded-full bg-[#FFF8F1] border border-[#FC8019]/40 text-[#E85D04] text-[11px] font-extrabold flex items-center gap-1 hover:bg-[#FC8019] hover:text-white transition"
          >
            <Play className="w-3 h-3 fill-current" />
            Demo
          </button>
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearchSubmit} className="mt-2.5 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search biryani, rolls, or 'spicy under ₹150'..."
            className="w-full bg-zinc-100 rounded-2xl pl-9 pr-4 py-2.5 text-xs font-medium text-[#202020] placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[#FC8019]/40"
          />
        </form>
      </header>

      <div className="px-4 pt-3 space-y-5">
        {/* Hero Banner: INTRODUCING BITES */}
        <section className="relative overflow-hidden rounded-3xl bg-[#101010] text-white shadow-lg">
          <img
            src="/media/dishes/chicken-tikka-roll.jpg"
            alt="Swiggy Bites Reels Discovery"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/30" />

          <div className="relative z-10 p-4.5 p-5 space-y-2.5">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FC8019] text-white text-[10px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" /> Introducing Bites
            </span>
            <h1 className="text-xl font-black leading-tight">
              Hungry but can&apos;t decide?
            </h1>
            <p className="text-xs text-zinc-200 max-w-[260px] leading-relaxed">
              Swipe real food Reels matched to your campus, budget &amp; ETA. Craving to cart in seconds.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate('/bites')}
                className="px-4 py-2.5 rounded-2xl bg-[#FC8019] hover:bg-[#E85D04] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-[#FC8019]/30 transition"
              >
                <PlayCircle className="w-4 h-4" />
                Explore Bites
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/food')}
                className="px-3 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-bold transition"
              >
                Browse Restaurants
              </button>
            </div>
          </div>
        </section>

        {/* What's on your mind? */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-extrabold text-[#202020]">What&apos;s on your mind?</h2>
            <button
              type="button"
              onClick={() => navigate('/bites')}
              className="text-xs font-bold text-[#FC8019]"
            >
              Watch Reels →
            </button>
          </div>
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
            {quickCravings.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setFilters((prev) => ({ ...prev, searchQuery: item.query, competitionPreset: false }));
                  setActiveBiteIndex(0);
                  navigate('/bites');
                }}
                className="shrink-0 flex flex-col items-center gap-1.5 group"
              >
                <div className="w-16 h-16 rounded-2xl overflow-hidden border border-zinc-200 bg-white shadow-sm group-hover:border-[#FC8019] transition">
                  <img src={item.img} alt={item.label} className="w-full h-full object-cover" />
                </div>
                <span className="text-[11px] font-bold text-zinc-700 group-hover:text-[#FC8019]">
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Group Bites & Match Night Entry */}
        <section className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/groups')}
            className="p-3.5 rounded-2xl bg-white border border-zinc-200 hover:border-[#FC8019] text-left shadow-sm transition"
          >
            <div className="w-8 h-8 rounded-xl bg-[#FFF8F1] text-[#FC8019] flex items-center justify-center mb-2">
              <Users className="w-4 h-4" />
            </div>
            <p className="text-xs font-extrabold text-[#202020]">Group Bites</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">Match Night combos &amp; per-person split</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setFilters((prev) => ({ ...prev, maxBudget: 150, maxEta: 25, lateNight: true }));
              setActiveBiteIndex(0);
              navigate('/bites');
            }}
            className="p-3.5 rounded-2xl bg-white border border-zinc-200 hover:border-[#FC8019] text-left shadow-sm transition"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-[#16845B] flex items-center justify-center mb-2">
              <Clock className="w-4 h-4" />
            </div>
            <p className="text-xs font-extrabold text-[#202020]">Under ₹150 · 25m</p>
            <p className="text-[11px] text-zinc-500 mt-0.5">Instant late-night student picks</p>
          </button>
        </section>

        {/* Dynamic SQL Campus Collections */}
        {collections.slice(0, 3).map((col) => (
          <section key={col.id} className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#202020]">{col.title}</h3>
                <p className="text-[11px] text-zinc-500">{col.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFilters((prev) => ({
                    ...prev,
                    maxBudget: col.filterParams?.maxBudget ?? null,
                    proteinMode: Boolean(col.filterParams?.proteinMode),
                    examNight: Boolean(col.filterParams?.examNight),
                    matchNight: Boolean(col.filterParams?.matchNight),
                    trendingOnly: Boolean(col.filterParams?.trendingOnly),
                    competitionPreset: false,
                  }));
                  setActiveBiteIndex(0);
                  navigate('/bites');
                }}
                className="text-xs font-bold text-[#FC8019]"
              >
                Open in Bites →
              </button>
            </div>

            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {col.items.map((dish: any) => (
                <button
                  key={dish.dish_id}
                  type="button"
                  onClick={() => navigate(`/restaurant/${dish.restaurant_id}`)}
                  className="shrink-0 w-36 bg-white rounded-2xl border border-zinc-200 overflow-hidden text-left shadow-sm hover:border-[#FC8019] transition"
                >
                  <div className="h-24 w-full bg-zinc-100 relative">
                    <img
                      src={dish.image_url || '/media/dishes/chicken-biryani.jpg'}
                      alt={dish.dish_name}
                      className="w-full h-full object-cover"
                    />
                    {dish.eta_minutes && (
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                        {dish.eta_minutes} min
                      </span>
                    )}
                  </div>
                  <div className="p-2.5">
                    <p className="text-xs font-bold text-[#202020] truncate">{dish.dish_name}</p>
                    <p className="text-[10px] text-zinc-500 truncate">{dish.restaurant_name}</p>
                    <p className="text-xs font-extrabold text-[#FC8019] mt-1">₹{dish.price}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}

        {/* Quick Links to Judge BI & SQL Data Centre */}
        <section className="grid grid-cols-2 gap-2 pt-1 pb-2">
          <button
            type="button"
            onClick={() => navigate('/judge')}
            className="py-2.5 px-3 rounded-xl bg-zinc-900 text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#FC8019]" />
            Judge Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/data')}
            className="py-2.5 px-3 rounded-xl bg-white border border-zinc-300 text-[#202020] text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5 text-[#FC8019]" />
            Data Control Centre
          </button>
        </section>
      </div>
    </div>
  );
};
