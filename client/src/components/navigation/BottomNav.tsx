import React from 'react';
import { Home, UtensilsCrossed, PlayCircle, Sparkles, User, ShoppingBag } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../stores/appStore';

export const BottomNav: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { cart } = useApp();

  const isBites = location.pathname.startsWith('/bites');
  const count = cart?.total_count ?? 0;

  const tabs = [
    { id: 'home', label: 'HOME', path: '/', icon: Home },
    { id: 'food', label: 'FOOD', path: '/food', icon: UtensilsCrossed },
    { id: 'bites', label: 'BITES', path: '/bites', icon: PlayCircle, featured: true },
    { id: 'dineout', label: 'DINEOUT', path: '/dineout', icon: Sparkles },
    { id: 'account', label: 'ACCOUNT', path: '/account', icon: User },
  ];

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav
      aria-label="Global Swiggy Navigation"
      className={`shrink-0 z-30 border-t px-1.5 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-colors ${
        isBites
          ? 'bg-[#101010]/95 border-white/10 text-zinc-400'
          : 'bg-white border-zinc-200 text-zinc-500'
      }`}
    >
      <div className="grid grid-cols-5 items-center">
        {tabs.map((tab) => {
          const active = isActive(tab.path);
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`relative flex flex-col items-center justify-center py-1 rounded-xl transition ${
                active
                  ? 'text-[#FC8019]'
                  : isBites
                  ? 'text-zinc-400 hover:text-white'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 ${tab.featured && active ? 'fill-[#FC8019]/20 stroke-[2.4]' : active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`}
                />
                {tab.id === 'account' && count > 0 && (
                  <span
                    title="Items in cart"
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#16845B] text-white text-[10px] font-bold flex items-center justify-center"
                  >
                    {count}
                  </span>
                )}
              </div>
              <span className={`text-[10px] mt-0.5 tracking-tight ${active ? 'font-extrabold' : 'font-semibold'}`}>
                {tab.label}
              </span>
              {tab.featured && (
                <span
                  className={`absolute -top-0.5 right-3 w-1.5 h-1.5 rounded-full ${
                    active ? 'bg-[#FC8019]' : 'bg-[#FC8019]/70'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {count > 0 && !location.pathname.startsWith('/cart') && !location.pathname.startsWith('/checkout') && (
        <button
          type="button"
          onClick={() => navigate('/cart')}
          className={`mt-1 w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-bold transition ${
            isBites
              ? 'bg-[#16845B] text-white hover:bg-[#126e4b]'
              : 'bg-[#16845B] text-white hover:bg-[#126e4b]'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5" />
            {count} {count === 1 ? 'item' : 'items'} · ₹{cart?.final_payable ?? 0}
          </span>
          <span className="underline-offset-2 font-extrabold">View Cart →</span>
        </button>
      )}
    </nav>
  );
};
