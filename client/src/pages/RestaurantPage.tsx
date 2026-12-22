import React, { useEffect, useState, useRef } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Star, Clock, Sparkles, Plus, Minus, PlayCircle } from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';
import { VegNonVegIcon } from '../components/shared/VegNonVegIcon';

export const RestaurantPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const fromBites = searchParams.get('fromBites') === '1';
  const featuredDishId = searchParams.get('dish');
  const modeParam = searchParams.get('mode') === 'traditional' ? 'traditional' : fromBites ? 'bites' : undefined;

  const { campusId, cart, handleAddToCart, updateCartQty, logEvent } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const scrollLoggedRef = useRef(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getRestaurantDetail(id, campusId)
      .then((res) => setData(res))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, campusId]);

  const handleReturn = () => {
    if (fromBites) {
      logEvent('restaurant_returned', { restaurant_id: id, mode: 'bites' });
      navigate('/bites');
    } else {
      logEvent('backtrack', { restaurant_id: id, mode: 'traditional' });
      navigate('/food');
    }
  };

  const getQtyInfo = (dishId: string) => {
    if (!cart) return { qty: 0, cartItemId: null as string | null };
    const matched = cart.items.filter((i) => i.dish_id === dishId);
    return {
      qty: matched.reduce((s, i) => s + i.quantity, 0),
      cartItemId: matched[0]?.cart_item_id ?? null,
    };
  };

  if (loading) {
    return <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">Loading restaurant menu…</div>;
  }

  if (!data?.restaurant) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-3">
        <p className="text-sm font-bold text-[#202020]">Restaurant not found</p>
        <button type="button" onClick={() => navigate(-1)} className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-bold">
          Go Back
        </button>
      </div>
    );
  }

  const { restaurant, delivery, student_reward, menu, related_bites } = data;
  const featuredDish = featuredDishId ? menu.find((d: any) => d.dish_id === featuredDishId) : null;
  const otherDishes = featuredDish ? menu.filter((d: any) => d.dish_id !== featuredDishId) : menu;

  return (
    <div
      className="flex-1 overflow-y-auto bg-[#F8F8FA] pb-6 no-scrollbar"
      onScroll={() => {
        if (!scrollLoggedRef.current) {
          scrollLoggedRef.current = true;
          logEvent('menu_scrolled', { restaurant_id: restaurant.restaurant_id, mode: modeParam });
        }
      }}
    >
      {/* Top Sticky Return Bar */}
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-zinc-100 px-3.5 py-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={handleReturn}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 hover:bg-zinc-200 text-xs font-extrabold text-[#202020] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-[#FC8019]" />
          {fromBites ? 'Back to Bites' : 'All Restaurants'}
        </button>
        <span className="text-[11px] font-bold text-zinc-500 truncate max-w-[170px]">{restaurant.restaurant_name}</span>
      </div>

      {/* Restaurant Cover & Meta */}
      <div className="relative h-40 w-full bg-zinc-900">
        <img
          src={restaurant.image_url || '/media/dishes/chicken-tikka-roll.jpg'}
          alt={restaurant.restaurant_name}
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <h1 className="text-xl font-black leading-tight">{restaurant.restaurant_name}</h1>
          <p className="text-xs text-zinc-200 mt-0.5">{restaurant.cuisine}</p>
        </div>
      </div>

      <div className="px-4 pt-3 space-y-4">
        {/* Rating, ETA & Delivery Source Card */}
        <div className="bg-white rounded-2xl p-3.5 border border-zinc-200 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1 font-extrabold text-[#16845B] bg-emerald-50 px-2 py-1 rounded-lg">
              <Star className="w-3.5 h-3.5 fill-[#16845B]" /> {restaurant.rating?.toFixed(1)}
            </span>
            <div>
              <p className="font-extrabold text-[#202020] flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#FC8019]" />
                {delivery?.estimated_delivery_minutes != null
                  ? `${delivery.estimated_delivery_minutes} mins`
                  : 'ETA Unavailable'}
              </p>
              <p className="text-[10px] text-zinc-500">{delivery?.source_label} · Fee ₹{delivery?.estimated_delivery_fee ?? 19}</p>
            </div>
          </div>
          {student_reward && (
            <span className="px-2.5 py-1 rounded-lg bg-[#FFF8F1] border border-[#FC8019]/30 text-[#E85D04] text-[10px] font-extrabold">
              {student_reward.label}
            </span>
          )}
        </div>

        {/* FEATURED IN YOUR BITE */}
        {featuredDish && (
          <div className="rounded-2xl bg-[#FFF8F1] border-2 border-[#FC8019] p-3.5 shadow-sm">
            <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#E85D04] mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              Featured in your Bite
            </div>
            <MenuDishRow
              dish={featuredDish}
              qtyInfo={getQtyInfo(featuredDish.dish_id)}
              onAdd={() =>
                handleAddToCart({
                  dishId: featuredDish.dish_id,
                  dishName: featuredDish.dish_name,
                  price: featuredDish.price,
                  dietaryType: featuredDish.dietary_type,
                  requiresCustomisation: featuredDish.requires_customisation,
                  customisationSchema: featuredDish.customisation_schema,
                  restaurantId: restaurant.restaurant_id,
                  modeOverride: modeParam,
                })
              }
              onInc={(id2, q) => updateCartQty(id2, q + 1)}
              onDec={(id2, q) => updateCartQty(id2, Math.max(0, q - 1))}
            />
          </div>
        )}

        {/* Related Bites strip */}
        {related_bites && related_bites.length > 0 && (
          <div>
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-zinc-500 mb-2">
              Watch Bites from {restaurant.restaurant_name}
            </h2>
            <div className="flex gap-2 overflow-x-auto no-scrollbar">
              {related_bites.map((rb: any) => (
                <button
                  key={rb.bite_id}
                  type="button"
                  onClick={() => navigate(`/bites?bite=${rb.bite_id}`)}
                  className="shrink-0 w-24 h-36 rounded-xl overflow-hidden relative bg-zinc-900 border border-zinc-200"
                >
                  <img
                    src={rb.poster_url || '/media/dishes/chicken-tikka-roll.jpg'}
                    alt={rb.dish_name}
                    className="w-full h-full object-cover opacity-85"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  <PlayCircle className="w-5 h-5 text-white absolute top-2 right-2" />
                  <div className="absolute bottom-1.5 left-1.5 right-1.5 text-left text-white">
                    <p className="text-[10px] font-bold truncate">{rb.dish_name}</p>
                    <p className="text-[10px] font-extrabold text-[#FC8019]">₹{rb.price}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Full Menu */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-extrabold text-[#202020]">
            {featuredDish ? 'Explore Full Menu' : `Full Menu (${menu.length})`}
          </h2>
          {otherDishes.map((dish: any) => (
            <div key={dish.dish_id} className="bg-white rounded-2xl p-3.5 border border-zinc-200 shadow-sm">
              <MenuDishRow
                dish={dish}
                qtyInfo={getQtyInfo(dish.dish_id)}
                onAdd={() =>
                  handleAddToCart({
                    dishId: dish.dish_id,
                    dishName: dish.dish_name,
                    price: dish.price,
                    dietaryType: dish.dietary_type,
                    requiresCustomisation: dish.requires_customisation,
                    customisationSchema: dish.customisation_schema,
                    restaurantId: restaurant.restaurant_id,
                    modeOverride: modeParam,
                  })
                }
                onInc={(id2, q) => updateCartQty(id2, q + 1)}
                onDec={(id2, q) => updateCartQty(id2, Math.max(0, q - 1))}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const MenuDishRow: React.FC<{
  dish: any;
  qtyInfo: { qty: number; cartItemId: string | null };
  onAdd: () => void;
  onInc: (id: string, q: number) => void;
  onDec: (id: string, q: number) => void;
}> = ({ dish, qtyInfo, onAdd, onInc, onDec }) => (
  <div className="flex items-start justify-between gap-3">
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <VegNonVegIcon type={dish.dietary_type} />
        {dish.protein_estimate >= 18 && (
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-[#16845B]">
            {dish.protein_estimate}g protein
          </span>
        )}
      </div>
      <h3 className="text-sm font-bold text-[#202020] mt-1">{dish.dish_name}</h3>
      <div className="flex items-center gap-1.5 mt-0.5">
        <span className="text-sm font-extrabold text-[#202020]">₹{dish.price}</span>
        {dish.original_price && dish.original_price > dish.price && (
          <span className="text-xs text-zinc-400 line-through">₹{dish.original_price}</span>
        )}
      </div>
      {dish.description && <p className="text-[11px] text-zinc-500 mt-1 line-clamp-2">{dish.description}</p>}
    </div>

    <div className="flex flex-col items-center gap-1.5 shrink-0">
      <img
        src={dish.image_url || '/media/dishes/chicken-biryani.jpg'}
        alt={dish.dish_name}
        className="w-20 h-20 rounded-xl object-cover bg-zinc-100"
      />
      {!dish.availability ? (
        <span className="text-[10px] font-bold text-zinc-400">Unavailable</span>
      ) : qtyInfo.qty > 0 && qtyInfo.cartItemId ? (
        <div className="flex items-center gap-2 bg-[#16845B] text-white rounded-xl px-2 py-1 text-xs font-extrabold">
          <button type="button" onClick={() => onDec(qtyInfo.cartItemId!, qtyInfo.qty)}>
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span>{qtyInfo.qty}</span>
          <button type="button" onClick={() => onInc(qtyInfo.cartItemId!, qtyInfo.qty)}>
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onAdd}
          className="px-4 py-1.5 rounded-xl bg-white border-2 border-[#FC8019] text-[#FC8019] hover:bg-[#FC8019] hover:text-white text-xs font-extrabold transition"
        >
          ADD +
        </button>
      )}
    </div>
  </div>
);
