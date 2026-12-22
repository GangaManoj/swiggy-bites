import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trash2, Plus, Minus, Clock, Sparkles, ShoppingBag } from 'lucide-react';
import { useApp } from '../stores/appStore';
import { VegNonVegIcon } from '../components/shared/VegNonVegIcon';

export const CartPage: React.FC = () => {
  const navigate = useNavigate();
  const { cart, updateCartQty, clearCart, logEvent } = useApp();

  useEffect(() => {
    logEvent('cart_viewed');
  }, [logEvent]);

  if (!cart || cart.items.length === 0) {
    return (
      <div className="flex-1 flex flex-col bg-[#F8F8FA]">
        <header className="bg-white px-4 py-3 border-b border-zinc-100 flex items-center gap-3">
          <button type="button" onClick={() => navigate(-1)} className="p-1.5 rounded-full bg-zinc-100">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-base font-extrabold text-[#202020]">Your Cart</h1>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
          <div className="w-16 h-16 rounded-full bg-[#FFF8F1] text-[#FC8019] flex items-center justify-center">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-base font-extrabold text-[#202020]">Your cart is empty</h2>
          <p className="text-xs text-zinc-500 max-w-[240px]">
            Swipe through Swiggy Bites to discover dishes matched to your craving, budget &amp; ETA.
          </p>
          <button
            type="button"
            onClick={() => navigate('/bites')}
            className="mt-1 px-5 py-2.5 rounded-2xl bg-[#FC8019] text-white text-xs font-extrabold"
          >
            Explore Bites
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[#F8F8FA] overflow-hidden">
      <header className="bg-white px-4 py-3 border-b border-zinc-100 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <button type="button" onClick={() => navigate(-1)} className="p-1.5 rounded-full bg-zinc-100">
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-sm font-extrabold text-[#202020]">{cart.restaurant_name}</h1>
            <p className="text-[11px] text-zinc-500 flex items-center gap-1">
              <Clock className="w-3 h-3 text-[#FC8019]" />
              {cart.delivery?.estimated_delivery_minutes != null
                ? `${cart.delivery.estimated_delivery_minutes} mins · ${cart.delivery.source_label}`
                : 'ETA Unavailable'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="text-xs font-bold text-red-600 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-red-50"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear
        </button>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
        <div className="bg-white rounded-2xl border border-zinc-200 divide-y divide-zinc-100">
          {cart.items.map((item) => (
            <div key={item.cart_item_id} className="p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <VegNonVegIcon type={item.dietary_type} />
                  <p className="text-sm font-bold text-[#202020] truncate">{item.dish_name}</p>
                </div>
                {item.selected_options.length > 0 && (
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    {item.selected_options.map((o) => o.label).join(', ')}
                  </p>
                )}
                <p className="text-xs font-bold text-zinc-600 mt-0.5">₹{item.unit_price} each</p>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                <div className="flex items-center gap-2 border border-[#16845B] rounded-xl px-2 py-1 text-xs font-extrabold text-[#16845B]">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => updateCartQty(item.cart_item_id, item.quantity - 1)}
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => updateCartQty(item.cart_item_id, item.quantity + 1)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <span className="text-xs font-extrabold text-[#202020]">₹{item.line_total}</span>
              </div>
            </div>
          ))}
        </div>

        {cart.applied_reward_label && (
          <div className="bg-emerald-50 border border-[#16845B]/30 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="font-bold text-[#16845B] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              {cart.applied_reward_label}
            </span>
            <span className="font-black text-[#16845B]">-₹{cart.discount}</span>
          </div>
        )}

        {/* Bill Summary */}
        <div className="bg-white rounded-2xl border border-zinc-200 p-4 space-y-2 text-xs">
          <h2 className="font-extrabold text-[#202020] uppercase tracking-wider text-[11px] mb-1">Bill Details</h2>
          <div className="flex justify-between text-zinc-600">
            <span>Item Total</span>
            <span className="font-semibold text-[#202020]">₹{cart.subtotal}</span>
          </div>
          {cart.discount > 0 && (
            <div className="flex justify-between text-[#16845B]">
              <span>Student Rewards Discount (Simulated)</span>
              <span className="font-bold">-₹{cart.discount}</span>
            </div>
          )}
          <div className="flex justify-between text-zinc-600">
            <span>Delivery Fee ({cart.delivery?.source_label || 'Estimate'})</span>
            <span className="font-semibold text-[#202020]">₹{cart.delivery_fee}</span>
          </div>
          <div className="flex justify-between text-zinc-600">
            <span>GST &amp; Charges (5%)</span>
            <span className="font-semibold text-[#202020]">₹{cart.tax}</span>
          </div>
          <div className="border-t border-zinc-100 pt-2 flex justify-between text-sm font-black text-[#202020]">
            <span>To Pay</span>
            <span>₹{cart.final_payable}</span>
          </div>
        </div>
      </div>

      <div className="bg-white border-t border-zinc-200 p-3.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            logEvent('checkout_started');
            navigate('/checkout');
          }}
          className="w-full py-3.5 rounded-2xl bg-[#16845B] hover:bg-[#126e4b] text-white font-extrabold text-sm shadow-lg transition"
        >
          Proceed to Simulated Checkout · ₹{cart.final_payable}
        </button>
      </div>
    </div>
  );
};
