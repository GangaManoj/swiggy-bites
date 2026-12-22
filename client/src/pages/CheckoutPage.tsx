import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, ShieldCheck, CheckCircle2, Clock, Sparkles } from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { sessionId, customerId, campusId, campuses, cart, discoveryMode, refreshCart, showToast } = useApp();

  const [paymentMethod, setPaymentMethod] = useState('Demo UPI (Simulated)');
  const [submitting, setSubmitting] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState<any>(null);

  const activeCampus = campuses.find((c) => c.campus_id === campusId);

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    try {
      const res = await api.checkout({
        sessionId,
        customerId,
        campusId,
        discoveryMode,
        paymentMethod,
      });
      setOrderConfirmation(res);
      await refreshCart();
      showToast('Simulated order placed!');
    } catch (err: any) {
      showToast(err?.message || 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderConfirmation) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#FFF8F1] p-5 flex flex-col justify-between no-scrollbar">
        <div className="space-y-4">
          <div className="bg-white rounded-3xl p-5 border border-[#16845B]/25 shadow-sm text-center space-y-2">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-50 text-[#16845B] flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">
              Prototype Simulation · Not a Real Swiggy Order
            </span>
            <h1 className="text-xl font-black text-[#202020]">Your Bite is on its way!</h1>
            <p className="text-xs text-zinc-600">
              Demo Order ID: <span className="font-mono font-bold text-[#202020]">{orderConfirmation.order_id}</span>
            </p>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF8F1] border border-[#FC8019]/30 text-xs font-extrabold text-[#E85D04]">
              <Clock className="w-3.5 h-3.5" />
              Estimated Arrival: {orderConfirmation.estimated_arrival_minutes} mins ({orderConfirmation.eta_source})
            </div>
          </div>

          {/* Simulated Tracking */}
          <div className="bg-white rounded-3xl p-4 border border-zinc-200 space-y-3">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500">
              Simulated Order Tracking
            </h2>
            <div className="space-y-2.5">
              {orderConfirmation.tracking_steps.map((st: any, i: number) => (
                <div key={i} className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                      st.completed ? 'bg-[#16845B] text-white' : 'bg-zinc-100 text-zinc-400'
                    }`}
                  >
                    {i + 1}
                  </span>
                  <span className={st.completed ? 'font-bold text-[#202020]' : 'text-zinc-500'}>{st.step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Order Summary */}
          <div className="bg-white rounded-3xl p-4 border border-zinc-200 space-y-2 text-xs">
            <div className="flex justify-between font-bold text-[#202020]">
              <span>{orderConfirmation.restaurant_name}</span>
              <span>₹{orderConfirmation.summary.final_payable}</span>
            </div>
            {orderConfirmation.summary.items.map((it: any) => (
              <div key={it.cart_item_id} className="flex justify-between text-zinc-600">
                <span>
                  {it.quantity}× {it.dish_name}
                </span>
                <span>₹{it.line_total}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-4">
          <button
            type="button"
            onClick={() => navigate('/judge')}
            className="py-3 rounded-2xl bg-[#202020] text-white text-xs font-extrabold"
          >
            Open Judge Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate('/bites')}
            className="py-3 rounded-2xl bg-[#FC8019] text-white text-xs font-extrabold"
          >
            Back to Bites
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F8F8FA] overflow-hidden">
      <header className="bg-white px-4 py-3 border-b border-zinc-100 flex items-center gap-2.5 shrink-0">
        <button type="button" onClick={() => navigate(-1)} className="p-1.5 rounded-full bg-zinc-100">
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-sm font-extrabold text-[#202020]">Simulated Checkout</h1>
          <p className="text-[11px] text-zinc-500">No real payment credentials or orders</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-start gap-2 text-xs text-amber-900">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>
            <strong>Competition Prototype Notice:</strong> This is a simulated checkout. No real payment is processed and no live Swiggy order is initiated.
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-3.5 space-y-1">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500">Delivering To</p>
          <p className="text-sm font-extrabold text-[#202020] flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#FC8019]" />
            {activeCampus?.campus_name || 'Campus Hostel'} ({activeCampus?.city || 'Mumbai'})
          </p>
          <p className="text-xs text-zinc-500">Main Hostel Gate Drop-off · {cart?.restaurant_name}</p>
        </div>

        {cart && (
          <div className="bg-white rounded-2xl border border-zinc-200 p-3.5 space-y-2 text-xs">
            <div className="flex justify-between font-bold text-[#202020]">
              <span>{cart.items.length} item(s) · {cart.delivery?.estimated_delivery_minutes ?? 20} min ETA</span>
              <span>₹{cart.final_payable}</span>
            </div>
            {cart.applied_reward_label && (
              <p className="text-[#16845B] font-semibold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> {cart.applied_reward_label} (-₹{cart.discount})
              </p>
            )}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-zinc-200 p-3.5 space-y-2">
          <p className="text-xs font-extrabold text-[#202020]">Demo Payment Method</p>
          {['Demo UPI (Simulated)', 'Campus Wallet (Simulated)', 'Pay on Delivery (Simulated)'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPaymentMethod(m)}
              className={`w-full text-left px-3 py-2.5 rounded-xl border text-xs font-bold transition ${
                paymentMethod === m
                  ? 'border-[#FC8019] bg-[#FFF8F1] text-[#202020]'
                  : 'border-zinc-200 text-zinc-600'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border-t border-zinc-200 p-3.5 shrink-0">
        <button
          type="button"
          disabled={submitting || !cart || cart.items.length === 0}
          onClick={handlePlaceOrder}
          className="w-full py-3.5 rounded-2xl bg-[#FC8019] hover:bg-[#E85D04] disabled:opacity-50 text-white font-extrabold text-sm shadow-lg"
        >
          {submitting ? 'Placing Demo Order…' : `Place Demo Order · ₹${cart?.final_payable ?? 0}`}
        </button>
      </div>
    </div>
  );
};
