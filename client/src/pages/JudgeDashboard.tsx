import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  RotateCcw,
  Download,
  UtensilsCrossed,
  PlayCircle,
  Database,
  Sparkles,
  AlertCircle,
  Calculator,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';

export const JudgeDashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    sessionId,
    customerId,
    campusId,
    customers,
    campuses,
    filters,
    simulatedHour,
    occasion,
    resetSession,
    triggerCompetitionDemo,
    switchCustomer,
    showToast,
  } = useApp();

  const [summary, setSummary] = useState<any>(null);
  const [historical, setHistorical] = useState<any>(null);
  const [adminStatus, setAdminStatus] = useState<any>(null);
  const [rankedFeed, setRankedFeed] = useState<any[]>([]);

  // Interactive Business Impact Simulator state (clearly labelled illustrative scenario)
  const [students, setStudents] = useState(5000);
  const [adoptionPct, setAdoptionPct] = useState(30);
  const [sessionsPerUser, setSessionsPerUser] = useState(2);
  const [incConvPct, setIncConvPct] = useState(12);
  const [aov, setAov] = useState(220);
  const [numCampuses, setNumCampuses] = useState(100);

  const loadAll = () => {
    api.getAnalyticsSummary(sessionId).then(setSummary).catch(() => {});
    api.getHistoricalAnalytics().then(setHistorical).catch(() => {});
    api.getAdminStatus().then(setAdminStatus).catch(() => {});
    api
      .getBitesFeed({ customerId, campusId, filters, simulatedHour, occasion })
      .then((res) => setRankedFeed(res.items || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadAll();
    const t = window.setInterval(() => {
      api.getAnalyticsSummary(sessionId).then(setSummary).catch(() => {});
    }, 3000);
    return () => window.clearInterval(t);
  }, [sessionId, customerId, campusId, filters, simulatedHour, occasion]);

  const activeCustomer = customers.find((c) => c.customer_id === customerId);
  const activeCampus = campuses.find((c) => c.campus_id === campusId);

  const bitesUsers = Math.round(students * (adoptionPct / 100));
  const monthlySessions = bitesUsers * sessionsPerUser;
  const incrementalOrders = Math.round(monthlySessions * (incConvPct / 100));
  const monthlyGovPerCampus = incrementalOrders * aov;
  const totalMonthlyGovLakhs = ((monthlyGovPerCampus * numCampuses) / 100000).toFixed(1);

  const comparisonChartData = summary
    ? [
        {
          metric: 'Clicks',
          Bites: summary.bites.clicks,
          Traditional: summary.traditional.clicks,
        },
        {
          metric: 'Swipes',
          Bites: summary.bites.swipes,
          Traditional: summary.traditional.swipes,
        },
        {
          metric: 'Backtracks',
          Bites: summary.bites.backtracks,
          Traditional: summary.traditional.backtracks,
        },
        {
          metric: 'Total Interactions',
          Bites: summary.bites.total_deliberate_interactions,
          Traditional: summary.traditional.total_deliberate_interactions,
        },
      ]
    : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Header Bar */}
      <header className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/bites')}
              className="px-3 py-1.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-xs font-bold flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Mobile App
            </button>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019]">
              Swiggy Food for Thought Challenge 2.0
            </span>
          </div>
          <h1 className="text-2xl font-black text-[#202020] mt-1">
            Swiggy Bites · Judge BI &amp; Proof Dashboard
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Active Customer: <strong>{activeCustomer?.anonymous_display_label}</strong> · Campus:{' '}
            <strong>{activeCampus?.campus_name}</strong> · Source:{' '}
            <strong>{adminStatus?.mcp?.dataSourceLabel || 'Loading…'}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/food')}
            className="px-3.5 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-bold flex items-center gap-1.5"
          >
            <UtensilsCrossed className="w-3.5 h-3.5 text-zinc-700" />
            Start Traditional Journey
          </button>
          <button
            type="button"
            onClick={() => navigate('/bites')}
            className="px-3.5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E85D04] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <PlayCircle className="w-3.5 h-3.5" />
            Start Bites Journey
          </button>
          <button
            type="button"
            onClick={async () => {
              await triggerCompetitionDemo();
              navigate('/bites');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#202020] hover:bg-black text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5 text-[#FC8019] fill-[#FC8019]" />
            Competition Preset
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/data')}
            className="px-3.5 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-bold flex items-center gap-1.5"
          >
            <Database className="w-3.5 h-3.5 text-[#FC8019]" />
            Data Control Centre
          </button>
          <a
            href={`/api/analytics/export?sessionId=${encodeURIComponent(sessionId)}&format=json`}
            className="px-3 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-bold flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> JSON
          </a>
          <a
            href={`/api/analytics/export?sessionId=${encodeURIComponent(sessionId)}&format=csv`}
            className="px-3 py-2 rounded-xl border border-zinc-300 bg-white hover:bg-zinc-50 text-xs font-bold flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </a>
          <button
            type="button"
            onClick={() => {
              resetSession();
              loadAll();
            }}
            className="px-3 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Session
          </button>
        </div>
      </header>

      {/* Section 1: Real Measured Session Comparison (TTFC & TTFR) */}
      <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019]">
              Live Measured Prototype Instrumentation
            </span>
            <h2 className="text-lg font-black text-[#202020]">
              Traditional Restaurant-First vs Swiggy Bites Dish-First Comparison
            </h2>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              summary?.comparison?.ttfc_reduction_pct !== null
                ? 'bg-emerald-50 text-[#16845B] border border-[#16845B]/30'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {summary?.comparison?.status_label || 'Complete both journeys to compare'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#FFF8F1] border border-[#FC8019]/25 p-4">
            <p className="text-[11px] font-bold text-zinc-600 uppercase">Bites TTFC (Time to First Cart)</p>
            <p className="text-2xl font-black text-[#FC8019] mt-1">
              {summary?.bites?.ttfc_seconds != null ? `${summary.bites.ttfc_seconds}s` : 'Pending'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              Traditional: {summary?.traditional?.ttfc_seconds != null ? `${summary.traditional.ttfc_seconds}s` : 'Pending'}
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4">
            <p className="text-[11px] font-bold text-zinc-600 uppercase">Bites TTFR (Time to Restaurant)</p>
            <p className="text-2xl font-black text-[#202020] mt-1">
              {summary?.bites?.ttfr_seconds != null ? `${summary.bites.ttfr_seconds}s` : 'Pending'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              Traditional: {summary?.traditional?.ttfr_seconds != null ? `${summary.traditional.ttfr_seconds}s` : 'Pending'}
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4">
            <p className="text-[11px] font-bold text-zinc-600 uppercase">Interaction Reduction</p>
            <p className="text-2xl font-black text-[#16845B] mt-1">
              {summary?.comparison?.interaction_reduction_pct != null
                ? `${summary.comparison.interaction_reduction_pct}%`
                : '—'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              {summary?.comparison?.interaction_reduction_pct == null
                ? 'Complete both journeys to compare'
                : `Bites ${summary.bites.interactions_to_cart} vs Trad ${summary.traditional.interactions_to_cart} to cart`}
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-50 border border-zinc-200 p-4">
            <p className="text-[11px] font-bold text-zinc-600 uppercase">Time-to-Cart Reduction</p>
            <p className="text-2xl font-black text-[#16845B] mt-1">
              {summary?.comparison?.ttfc_reduction_pct != null ? `${summary.comparison.ttfc_reduction_pct}%` : '—'}
            </p>
            <p className="text-[11px] text-zinc-500 mt-1">
              TTFR reduction:{' '}
              {summary?.comparison?.ttfr_reduction_pct != null ? `${summary.comparison.ttfr_reduction_pct}%` : '—'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-56 bg-zinc-50 rounded-2xl p-3 border border-zinc-100">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={comparisonChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="Bites" fill="#FC8019" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Traditional" fill="#3F3F46" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-100 text-xs space-y-2">
            <h3 className="font-extrabold text-[#202020]">Counting &amp; Timestamp Methodology</h3>
            <p className="text-zinc-600 leading-relaxed">{summary?.comparison?.methodology_note}</p>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
              <div className="bg-white p-2.5 rounded-xl border border-zinc-200">
                <p className="font-bold text-[#FC8019]">Bites Mode</p>
                <p>Clicks: {summary?.bites?.clicks ?? 0} · Swipes: {summary?.bites?.swipes ?? 0}</p>
                <p>Rest Opens: {summary?.bites?.restaurant_opens ?? 0} · Orders: {summary?.bites?.demo_orders ?? 0}</p>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-zinc-200">
                <p className="font-bold text-zinc-700">Traditional Mode</p>
                <p>Clicks: {summary?.traditional?.clicks ?? 0} · Backtracks: {summary?.traditional?.backtracks ?? 0}</p>
                <p>Rest Opens: {summary?.traditional?.restaurant_opens ?? 0} · Orders: {summary?.traditional?.demo_orders ?? 0}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Campus Taste Graph Live Score Breakdown */}
      <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> Explainable Ranking Engine
            </span>
            <h2 className="text-lg font-black text-[#202020]">Campus Taste Graph · Top Ranked Bites</h2>
          </div>
          <select
            value={customerId}
            onChange={(e) => switchCustomer(e.target.value)}
            className="bg-zinc-100 border border-zinc-200 rounded-xl px-3 py-2 text-xs font-bold"
          >
            {customers.map((c) => (
              <option key={c.customer_id} value={c.customer_id}>
                {c.anonymous_display_label} ({c.customer_segment})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500 uppercase text-[10px]">
                <th className="py-2 pr-3">Rank</th>
                <th className="py-2 pr-3">Dish &amp; Restaurant</th>
                <th className="py-2 pr-3">Price / ETA</th>
                <th className="py-2 pr-3">Bite Score</th>
                <th className="py-2">SQL Signal Explanation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {rankedFeed.slice(0, 6).map((b, i) => (
                <tr key={b.bite_id}>
                  <td className="py-2.5 pr-3 font-black text-[#FC8019]">#{i + 1}</td>
                  <td className="py-2.5 pr-3">
                    <p className="font-bold text-[#202020]">{b.dish.dish_name}</p>
                    <p className="text-[11px] text-zinc-500">{b.restaurant.restaurant_name}</p>
                  </td>
                  <td className="py-2.5 pr-3 font-semibold">
                    ₹{b.dish.price} · {b.delivery.estimated_delivery_minutes ?? 'N/A'}m{' '}
                    <span className="block text-[10px] text-zinc-400">{b.delivery.source_label}</span>
                  </td>
                  <td className="py-2.5 pr-3 font-black text-[#202020]">{(b.bite_score * 100).toFixed(1)}</td>
                  <td className="py-2.5 text-zinc-600">{b.explanations.join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Historical SQL Business Analytics */}
      <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-4">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500">
            Historical Dataset Analytics (Separate from Prototype Interaction Metrics)
          </span>
          <h2 className="text-lg font-black text-[#202020]">SQL Order &amp; Campus Demand Overview</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200">
            <p className="text-[10px] font-bold text-zinc-500 uppercase">Historical Orders</p>
            <p className="text-xl font-black mt-0.5">{historical?.counts?.total_orders ?? '—'}</p>
          </div>
          <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200">
            <p className="text-[10px] font-bold text-zinc-500 uppercase">Avg Order Value</p>
            <p className="text-xl font-black mt-0.5">₹{historical?.metrics?.aov ?? '—'}</p>
          </div>
          <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200">
            <p className="text-[10px] font-bold text-zinc-500 uppercase">Historical GOV</p>
            <p className="text-xl font-black mt-0.5">₹{historical?.metrics?.gov ?? '—'}</p>
          </div>
          <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200">
            <p className="text-[10px] font-bold text-zinc-500 uppercase">Repeat-Order Rate</p>
            <p className="text-xl font-black mt-0.5">{historical?.metrics?.repeat_order_rate_pct ?? '—'}%</p>
          </div>
          <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200">
            <p className="text-[10px] font-bold text-zinc-500 uppercase">Median Delivery</p>
            <p className="text-xl font-black mt-0.5">{historical?.metrics?.median_delivery_duration ?? '—'}m</p>
          </div>
          <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200">
            <p className="text-[10px] font-bold text-zinc-500 uppercase">Restaurants / Dishes</p>
            <p className="text-xl font-black mt-0.5">
              {historical?.counts?.restaurants ?? 0} / {historical?.counts?.dishes ?? 0}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-56 bg-zinc-50 rounded-2xl p-3 border border-zinc-100">
            <p className="text-xs font-bold text-zinc-700 mb-2">Cuisine Order Volume (Historical SQL)</p>
            <ResponsiveContainer width="100%" height="88%">
              <BarChart data={historical?.cuisine_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis dataKey="cuisine" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#FC8019" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="h-56 bg-zinc-50 rounded-2xl p-3 border border-zinc-100">
            <p className="text-xs font-bold text-zinc-700 mb-2">Peak Ordering Hours (UTC Hour from SQL)</p>
            <ResponsiveContainer width="100%" height="88%">
              <BarChart data={historical?.peak_hours || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#16845B" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Section 4: Synthetic Research Model + Business Impact Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Synthetic Research */}
        <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-[#202020]">Proposed Student Survey Model (n = 240)</h2>
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
              SYNTHETIC RESEARCH MODEL — NOT ACTUAL PRIMARY RESEARCH
            </span>
          </div>
          <div className="space-y-2 text-xs">
            {[
              ['68%', 'sometimes open food apps without knowing exactly what to order'],
              ['61%', 'fall back to familiar restaurants'],
              ['57%', 'consider price, ETA and visual appearance together'],
              ['54%', 'would explore more if choosing were easier'],
              ['46%', 'have postponed or abandoned orders because choosing felt difficult'],
              ['43%', 'say campus popularity could increase trial confidence'],
            ].map(([pct, desc]) => (
              <div key={desc} className="flex items-center gap-3 bg-zinc-50 px-3 py-2 rounded-xl border border-zinc-100">
                <span className="text-sm font-black text-[#FC8019] w-10 shrink-0">{pct}</span>
                <span className="text-zinc-700">{desc}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Business Impact Simulator */}
        <section className="bg-white rounded-3xl border border-zinc-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-[#202020] flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#FC8019]" /> Business Impact Simulator
            </h2>
            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
              ILLUSTRATIVE SCENARIO — NOT A FORECAST
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500">Addressable Students</span>
              <input type="number" value={students} onChange={(e) => setStudents(Number(e.target.value))} className="w-full border border-zinc-200 rounded-xl px-2.5 py-1.5 font-bold" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500">Monthly Adoption (%)</span>
              <input type="number" value={adoptionPct} onChange={(e) => setAdoptionPct(Number(e.target.value))} className="w-full border border-zinc-200 rounded-xl px-2.5 py-1.5 font-bold" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500">Sessions / User / Mo</span>
              <input type="number" value={sessionsPerUser} onChange={(e) => setSessionsPerUser(Number(e.target.value))} className="w-full border border-zinc-200 rounded-xl px-2.5 py-1.5 font-bold" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500">Incremental Conv (pp)</span>
              <input type="number" value={incConvPct} onChange={(e) => setIncConvPct(Number(e.target.value))} className="w-full border border-zinc-200 rounded-xl px-2.5 py-1.5 font-bold" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500">AOV (₹)</span>
              <input type="number" value={aov} onChange={(e) => setAov(Number(e.target.value))} className="w-full border border-zinc-200 rounded-xl px-2.5 py-1.5 font-bold" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-zinc-500">Campuses</span>
              <input type="number" value={numCampuses} onChange={(e) => setNumCampuses(Number(e.target.value))} className="w-full border border-zinc-200 rounded-xl px-2.5 py-1.5 font-bold" />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1 text-xs">
            <div className="bg-[#FFF8F1] rounded-2xl p-3 border border-[#FC8019]/25">
              <p className="text-[10px] font-bold text-zinc-500">Bites Users / Sessions</p>
              <p className="text-base font-black text-[#202020]">{bitesUsers.toLocaleString()} / {monthlySessions.toLocaleString()}</p>
            </div>
            <div className="bg-[#FFF8F1] rounded-2xl p-3 border border-[#FC8019]/25">
              <p className="text-[10px] font-bold text-zinc-500">Incremental Orders / Campus</p>
              <p className="text-base font-black text-[#FC8019]">{incrementalOrders.toLocaleString()} orders/mo</p>
            </div>
            <div className="bg-zinc-50 rounded-2xl p-3 border border-zinc-200">
              <p className="text-[10px] font-bold text-zinc-500">Incremental GOV / Campus</p>
              <p className="text-base font-black text-[#202020]">₹{monthlyGovPerCampus.toLocaleString()}</p>
            </div>
            <div className="bg-emerald-50 rounded-2xl p-3 border border-[#16845B]/30">
              <p className="text-[10px] font-bold text-zinc-500">Across {numCampuses} Campuses</p>
              <p className="text-base font-black text-[#16845B]">₹{totalMonthlyGovLakhs} lakh / mo</p>
            </div>
          </div>
          <p className="text-[11px] text-zinc-500 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            GOV is Gross Order Value — not Swiggy net revenue or profit. Hypotheses only until piloted.
          </p>
        </section>
      </div>
    </div>
  );
};
