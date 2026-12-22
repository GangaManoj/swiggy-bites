import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Play, BarChart3, Database, Clock, UserCheck, RotateCcw, Sparkles } from 'lucide-react';
import { useApp } from '../../stores/appStore';
import { api } from '../../services/api';

export const MobileFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    customerId,
    customers,
    switchCustomer,
    simulatedHour,
    occasion,
    setSimulation,
    triggerCompetitionDemo,
    resetSession,
    sessionId,
    toast,
  } = useApp();

  const [telemetry, setTelemetry] = useState<any>(null);

  const isDesktopFullPage =
    location.pathname.startsWith('/judge') || location.pathname.startsWith('/admin');

  useEffect(() => {
    if (isDesktopFullPage) return;
    let mounted = true;
    const poll = () => {
      api
        .getAnalyticsSummary(sessionId)
        .then((res) => {
          if (mounted) setTelemetry(res);
        })
        .catch(() => {});
    };
    poll();
    const t = window.setInterval(poll, 2500);
    return () => {
      mounted = false;
      window.clearInterval(t);
    };
  }, [sessionId, isDesktopFullPage, location.pathname]);

  if (isDesktopFullPage) {
    return (
      <div className="min-h-screen bg-[#F7F7F8] text-[#202020]">
        {children}
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 bg-[#202020] text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xl">
            {toast}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] w-full bg-zinc-950 lg:bg-[#141416] flex items-center justify-center lg:gap-8 lg:px-6 lg:py-4">
      {/* Mobile Consumer Viewport (390-430px) */}
      <div className="relative w-full max-w-[430px] h-[100dvh] lg:h-[min(860px,calc(100dvh-2rem))] bg-white lg:rounded-[34px] lg:shadow-[0_24px_80px_rgba(0,0,0,0.65)] lg:border lg:border-white/10 overflow-hidden flex flex-col">
        {children}

        {toast && (
          <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-[#202020]/95 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg whitespace-nowrap border border-white/10">
            {toast}
          </div>
        )}
      </div>

      {/* Optional Judge Demonstration Companion Panel (Desktop Only) */}
      <aside className="hidden xl:flex flex-col w-[380px] h-[min(860px,calc(100dvh-2rem))] bg-[#1C1C21] text-zinc-100 rounded-3xl border border-white/10 p-5 overflow-y-auto space-y-4 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FC8019]">
              Swiggy Bites · V3.0 Demo Companion
            </p>
            <h2 className="text-base font-bold text-white">Judge Control & Live Telemetry</h2>
          </div>
          <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-white/10 text-zinc-300">
            Desktop View
          </span>
        </div>

        {/* Start Competition Demo CTA */}
        <button
          type="button"
          onClick={async () => {
            await triggerCompetitionDemo();
            navigate('/bites');
          }}
          className="w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-[#FC8019] to-[#E85D04] hover:brightness-105 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FC8019]/25 transition"
        >
          <Play className="w-4 h-4 fill-white" />
          Start Competition Demo (Arjun · 11:24 PM)
        </button>

        {/* Customer Profile Switcher */}
        <div className="bg-white/5 rounded-2xl p-3.5 space-y-2 border border-white/10">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
            <UserCheck className="w-3.5 h-3.5 text-[#FC8019]" />
            Active Student Profile (SQL Personalisation)
          </div>
          <select
            value={customerId}
            onChange={(e) => switchCustomer(e.target.value)}
            className="w-full bg-zinc-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FC8019]"
          >
            {customers.map((c) => (
              <option key={c.customer_id} value={c.customer_id}>
                {c.anonymous_display_label} — {c.customer_segment}
              </option>
            ))}
          </select>
        </div>

        {/* Context Simulation */}
        <div className="bg-white/5 rounded-2xl p-3.5 space-y-2.5 border border-white/10">
          <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-300">
            <Clock className="w-3.5 h-3.5 text-[#FC8019]" />
            Simulated Context ({simulatedHour}:00 · {occasion})
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: '11:24 PM · Late Night', h: 23, o: 'Late Night' },
              { label: '1:00 AM · Exam Night', h: 1, o: 'Exam Night' },
              { label: '8:30 PM · Match Night', h: 20, o: 'Match Night' },
              { label: '1:00 PM · Lunch Rush', h: 13, o: 'Lunch' },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setSimulation(p.h, p.o)}
                className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border text-left transition ${
                  simulatedHour === p.h && occasion === p.o
                    ? 'border-[#FC8019] bg-[#FC8019]/20 text-white'
                    : 'border-white/10 bg-zinc-900/60 text-zinc-400 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Real Measured Comparison Telemetry */}
        <div className="bg-white/5 rounded-2xl p-3.5 space-y-2.5 border border-white/10">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FC8019]" />
              Measured Session Telemetry
            </span>
            <button
              type="button"
              onClick={resetSession}
              className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-zinc-900/80 p-2.5 rounded-xl border border-white/5">
              <p className="text-[10px] text-zinc-400 uppercase font-semibold">Bites TTFC / TTFR</p>
              <p className="text-sm font-extrabold text-[#FC8019] mt-0.5">
                {telemetry?.bites?.ttfc_seconds != null ? `${telemetry.bites.ttfc_seconds}s` : '—'} /{' '}
                {telemetry?.bites?.ttfr_seconds != null ? `${telemetry.bites.ttfr_seconds}s` : '—'}
              </p>
              <p className="text-[10px] text-zinc-400 mt-0.5">
                {telemetry?.bites?.clicks ?? 0} clicks · {telemetry?.bites?.swipes ?? 0} swipes
              </p>
            </div>
            <div className="bg-zinc-900/80 p-2.5 rounded-xl border border-white/5">
              <p className="text-[10px] text-zinc-400 uppercase font-semibold">Traditional TTFC / TTFR</p>
              <p className="text-sm font-extrabold text-zinc-200 mt-0.5">
                {telemetry?.traditional?.ttfc_seconds != null ? `${telemetry.traditional.ttfc_seconds}s` : '—'} /{' '}
                {telemetry?.traditional?.ttfr_seconds != null ? `${telemetry.traditional.ttfr_seconds}s` : '—'}
              </p>
              <p className="text-[10px] text-zinc-400 mt-0.5">
                {telemetry?.traditional?.clicks ?? 0} clicks · {telemetry?.traditional?.backtracks ?? 0} backtracks
              </p>
            </div>
          </div>
          <p className="text-[11px] text-zinc-400">
            {telemetry?.comparison?.interaction_reduction_pct != null
              ? `Measured interaction reduction to cart: ${telemetry.comparison.interaction_reduction_pct}%`
              : 'Try both Food (Traditional) & Bites in this session to compare measured TTFC.'}
          </p>
        </div>

        {/* Navigation shortcuts to full-screen desktop surfaces */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => navigate('/judge')}
            className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center justify-center gap-1.5 text-white transition"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#FC8019]" />
            Judge Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/admin/data')}
            className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold flex items-center justify-center gap-1.5 text-white transition"
          >
            <Database className="w-3.5 h-3.5 text-[#FC8019]" />
            SQL Data Centre
          </button>
        </div>
      </aside>
    </div>
  );
};
