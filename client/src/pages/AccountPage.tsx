import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bookmark, Trash2, BarChart3, Database, UserCheck, ShoppingBag, PlayCircle } from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';
import { VegNonVegIcon } from '../components/shared/VegNonVegIcon';

export const AccountPage: React.FC = () => {
  const navigate = useNavigate();
  const { customerId, customers, switchCustomer, showToast } = useApp();
  const [saved, setSaved] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);

  const loadAccountData = () => {
    api
      .getSavedBites(customerId)
      .then((r) => setSaved(r.saved || []))
      .catch(() => {});
    api
      .getDemoOrders(customerId)
      .then((r) => setOrders(r.orders || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadAccountData();
  }, [customerId]);

  const activeCustomer = customers.find((c) => c.customer_id === customerId);

  return (
    <div className="flex-1 overflow-y-auto bg-[#F8F8FA] pb-6 no-scrollbar">
      <header className="bg-white px-4 py-4 border-b border-zinc-100">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FC8019]">
          Anonymised Student Profile
        </span>
        <h1 className="text-lg font-black text-[#202020]">{activeCustomer?.anonymous_display_label || 'Student Account'}</h1>
        <p className="text-xs text-zinc-500 mt-0.5">{activeCustomer?.customer_segment}</p>

        <div className="mt-3">
          <label className="text-[11px] font-bold text-zinc-600 flex items-center gap-1 mb-1">
            <UserCheck className="w-3.5 h-3.5 text-[#FC8019]" /> Switch Customer Profile (SQL Personalisation)
          </label>
          <select
            value={customerId}
            onChange={(e) => switchCustomer(e.target.value)}
            className="w-full bg-zinc-100 rounded-xl px-3 py-2 text-xs font-semibold text-[#202020] border border-zinc-200"
          >
            {customers.map((c) => (
              <option key={c.customer_id} value={c.customer_id}>
                {c.anonymous_display_label} — {c.customer_segment}
              </option>
            ))}
          </select>
        </div>
      </header>

      <div className="p-4 space-y-5">
        {/* Saved Bites */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#202020] flex items-center gap-1.5">
              <Bookmark className="w-4 h-4 text-[#FC8019]" /> Saved Bites ({saved.length})
            </h2>
            <button
              type="button"
              onClick={() => navigate('/bites')}
              className="text-xs font-bold text-[#FC8019]"
            >
              Open Feed →
            </button>
          </div>
          {saved.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 text-xs text-zinc-500">
              No saved Bites yet. Tap the bookmark icon on any Bite video to save it here.
            </div>
          ) : (
            <div className="space-y-2">
              {saved.map((item) => (
                <div
                  key={item.bite_id}
                  className="bg-white rounded-2xl border border-zinc-200 p-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => navigate(`/bites?bite=${item.bite_id}`)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <img
                      src={item.poster_url || item.image_url || '/media/dishes/chicken-tikka-roll.jpg'}
                      alt={item.dish_name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <VegNonVegIcon type={item.dietary_type} />
                        <p className="text-xs font-extrabold text-[#202020] truncate">{item.dish_name}</p>
                      </div>
                      <p className="text-[11px] text-zinc-500 truncate">
                        {item.restaurant_name} · ₹{item.price}
                      </p>
                    </div>
                  </button>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/bites?bite=${item.bite_id}`)}
                      className="p-2 rounded-xl bg-[#FFF8F1] text-[#FC8019]"
                      aria-label="Open Bite"
                    >
                      <PlayCircle className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/saved/${encodeURIComponent(item.bite_id)}?customerId=${encodeURIComponent(customerId)}`, {
                          method: 'DELETE',
                        });
                        showToast('Removed saved Bite');
                        loadAccountData();
                      }}
                      className="p-2 rounded-xl bg-zinc-100 text-zinc-600 hover:text-red-600"
                      aria-label="Remove saved Bite"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Demo Orders */}
        <section className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#202020] flex items-center gap-1.5">
            <ShoppingBag className="w-4 h-4 text-[#16845B]" /> Simulated Demo Orders ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-zinc-200 p-4 text-xs text-zinc-500">
              No simulated orders placed in this profile yet.
            </div>
          ) : (
            orders.map((ord) => (
              <div key={ord.order_id} className="bg-white rounded-2xl border border-zinc-200 p-3 flex justify-between text-xs">
                <div>
                  <p className="font-extrabold text-[#202020]">{ord.restaurant_name}</p>
                  <p className="text-[11px] text-zinc-500 font-mono">{ord.order_id}</p>
                </div>
                <div className="text-right">
                  <p className="font-extrabold text-[#202020]">₹{ord.total_amount}</p>
                  <span className="text-[10px] font-bold text-[#16845B]">DEMO CONFIRMED</span>
                </div>
              </div>
            ))
          )}
        </section>

        {/* Admin & Judge Dashboards */}
        <section className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => navigate('/judge')}
            className="py-3 px-3 rounded-2xl bg-[#202020] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <BarChart3 className="w-4 h-4 text-[#FC8019]" />
            Judge Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/data')}
            className="py-3 px-3 rounded-2xl bg-white border border-zinc-300 text-[#202020] text-xs font-extrabold flex items-center justify-center gap-1.5"
          >
            <Database className="w-4 h-4 text-[#FC8019]" />
            Data Control Centre
          </button>
        </section>
      </div>
    </div>
  );
};
