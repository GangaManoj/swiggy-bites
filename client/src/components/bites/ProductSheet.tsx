import React from 'react';
import { X, Clock, Star, Store, Plus } from 'lucide-react';
import { RankedBiteItem, TaggedProductItem } from '../../types';
import { VegNonVegIcon } from '../shared/VegNonVegIcon';

interface Props {
  bite: RankedBiteItem | null;
  onClose: () => void;
  onAddProduct: (product: TaggedProductItem) => void;
  onAddEntireMeal?: () => void;
  onOpenRestaurant: (restaurantId: string) => void;
}

export const ProductSheet: React.FC<Props> = ({
  bite,
  onClose,
  onAddProduct,
  onAddEntireMeal,
  onOpenRestaurant,
}) => {
  if (!bite) return null;

  const products = bite.tagged_products.length > 0
    ? bite.tagged_products
    : [
        {
          dish_id: bite.dish.dish_id,
          dish_name: bite.dish.dish_name,
          price: bite.dish.price,
          original_price: bite.dish.original_price,
          dietary_type: bite.dish.dietary_type,
          image_url: bite.dish.image_url,
          requires_customisation: bite.dish.requires_customisation,
          customisation_schema: bite.dish.customisation_schema,
          is_primary: true,
        },
      ];

  const totalComboPrice = products.reduce((s, p) => s + p.price, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-[2px]" onClick={onClose}>
      <div
        className="w-full max-w-[430px] bg-white rounded-t-3xl p-5 pb-6 shadow-2xl max-h-[82dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-zinc-100 pb-3">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#FC8019]">
              {products.length > 1 ? `Products in this Bite (${products.length})` : 'Dish Details'}
            </span>
            <h3 className="text-lg font-extrabold text-[#202020] mt-0.5">{bite.dish.dish_name}</h3>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRestaurant(bite.restaurant_id);
              }}
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-[#FC8019]"
            >
              <Store className="w-3.5 h-3.5 text-[#FC8019]" />
              <span>{bite.restaurant.restaurant_name}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 text-[#16845B] font-bold">
                <Star className="w-3 h-3 fill-[#16845B]" /> {bite.restaurant.rating?.toFixed(1)}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5">
                <Clock className="w-3 h-3" />{' '}
                {bite.delivery.estimated_delivery_minutes != null
                  ? `${bite.delivery.estimated_delivery_minutes} min`
                  : 'ETA N/A'}
              </span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product sheet"
            className="p-1.5 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto py-3 space-y-3 flex-1">
          {bite.dish.description && (
            <p className="text-xs text-zinc-600 leading-relaxed bg-[#FFF8F1] px-3 py-2 rounded-xl border border-[#FC8019]/15">
              {bite.dish.description}
              {bite.dish.protein_estimate ? ` · ~${bite.dish.protein_estimate}g protein` : ''}
            </p>
          )}

          {products.map((prod) => (
            <div
              key={prod.dish_id}
              className={`flex items-center justify-between gap-3 p-3 rounded-2xl border ${
                prod.is_primary ? 'border-[#FC8019]/40 bg-[#FFF8F1]/60' : 'border-zinc-200 bg-white'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={prod.image_url || '/media/dishes/chicken-biryani.jpg'}
                  alt={prod.dish_name}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 bg-zinc-100"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <VegNonVegIcon type={prod.dietary_type} />
                    {prod.is_primary && (
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#FC8019]/15 text-[#E85D04]">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-[#202020] truncate mt-0.5">{prod.dish_name}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-sm font-extrabold text-[#202020]">₹{prod.price}</span>
                    {prod.original_price && prod.original_price > prod.price && (
                      <span className="text-xs text-zinc-400 line-through">₹{prod.original_price}</span>
                    )}
                    {prod.requires_customisation && (
                      <span className="text-[10px] text-zinc-500">· Customisable</span>
                    )}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAddProduct(prod)}
                className="shrink-0 px-3.5 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E85D04] text-white text-xs font-extrabold flex items-center gap-1 shadow-sm"
              >
                ADD <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>

        {products.length > 1 && onAddEntireMeal && (
          <button
            type="button"
            onClick={() => {
              onAddEntireMeal();
              onClose();
            }}
            className="mt-2 w-full py-3 rounded-2xl bg-[#202020] hover:bg-black text-white text-xs font-extrabold flex items-center justify-center gap-2"
          >
            Add entire meal ({products.length} items) · ₹{totalComboPrice}
          </button>
        )}
      </div>
    </div>
  );
};
