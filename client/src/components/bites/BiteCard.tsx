import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Share2,
  Store,
  Sparkles,
  MoreVertical,
  Star,
  Clock,
  ChevronRight,
  Plus,
  Minus,
  ShoppingBag,
  Pause,
  Play,
  ArrowUp,
} from 'lucide-react';
import { RankedBiteItem } from '../../types';
import { VegNonVegIcon } from '../shared/VegNonVegIcon';

interface Props {
  bite: RankedBiteItem;
  isActive: boolean;
  isNear: boolean;
  isFirst: boolean;
  muted: boolean;
  cartQty: number;
  onAdd: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onOpenRestaurant: () => void;
  onToggleSave: () => void;
  onShare: () => void;
  onOpenWhy: () => void;
  onOpenMore: () => void;
  onOpenProducts: () => void;
  onVideoPlaybackEvent?: (type: 'video_started' | 'video_paused') => void;
}

export const BiteCard: React.FC<Props> = ({
  bite,
  isActive,
  isNear,
  isFirst,
  muted,
  cartQty,
  onAdd,
  onIncrement,
  onDecrement,
  onOpenRestaurant,
  onToggleSave,
  onShare,
  onOpenWhy,
  onOpenMore,
  onOpenProducts,
  onVideoPlaybackEvent,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const [userPaused, setUserPaused] = useState(false);

  const isRealVideo = bite.media_type === 'video' && Boolean(bite.video_url) && !videoFailed;

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !isRealVideo) return;

    if (isActive && !userPaused) {
      vid.muted = muted;
      const p = vid.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          // Browser autoplay fallback
        });
      }
      onVideoPlaybackEvent?.('video_started');
    } else {
      vid.pause();
      if (!isActive) {
        setUserPaused(false);
      }
    }
  }, [isActive, isRealVideo, muted, userPaused, onVideoPlaybackEvent]);

  const handleTogglePlay = () => {
    if (!isRealVideo || !videoRef.current) return;
    if (videoRef.current.paused) {
      setUserPaused(false);
      videoRef.current.play().catch(() => {});
      onVideoPlaybackEvent?.('video_started');
    } else {
      setUserPaused(true);
      videoRef.current.pause();
      onVideoPlaybackEvent?.('video_paused');
    }
  };

  return (
    <section
      data-bite-id={bite.bite_id}
      className="reels-snap-item relative w-full h-full shrink-0 bg-[#101010] overflow-hidden select-none"
    >
      {/* Full-bleed Food Media */}
      {isRealVideo ? (
        <video
          ref={videoRef}
          src={bite.video_url!}
          poster={bite.poster_url || undefined}
          loop
          playsInline
          muted={muted}
          preload={isActive || isNear ? 'auto' : 'none'}
          onError={() => setVideoFailed(true)}
          onClick={handleTogglePlay}
          className="absolute inset-0 w-full h-full object-cover cursor-pointer"
        />
      ) : (
        <img
          src={bite.poster_url || bite.dish.image_url || '/media/dishes/chicken-tikka-roll.jpg'}
          alt={bite.dish.dish_name}
          loading={isActive || isNear ? 'eager' : 'lazy'}
          className={`absolute inset-0 w-full h-full object-cover ${isActive ? 'animate-food-fallback' : ''}`}
        />
      )}

      {/* Play/Pause indicator for real videos */}
      {isRealVideo && userPaused && (
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label="Resume video"
          className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-black/55 text-white flex items-center justify-center backdrop-blur-sm z-10"
        >
          <Play className="w-7 h-7 fill-white ml-0.5" />
        </button>
      )}
      {isRealVideo && !userPaused && (
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label="Pause video"
          className="sr-only"
        >
          <Pause />
        </button>
      )}

      {/* Top & Bottom Readability Gradients */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/75 via-black/35 to-transparent z-[1]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-72 bg-gradient-to-t from-black/95 via-black/70 to-transparent z-[1]" />

      {/* Right-Side Action Rail */}
      <div className="absolute right-2.5 bottom-36 z-20 flex flex-col items-center gap-3.5">
        <button
          type="button"
          onClick={onToggleSave}
          aria-label={bite.is_saved ? 'Remove saved bite' : 'Save bite'}
          className="flex flex-col items-center gap-0.5 group"
        >
          <span
            className={`w-10 h-10 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
              bite.is_saved
                ? 'bg-[#FC8019] border-[#FC8019] text-white'
                : 'bg-black/45 border-white/15 text-white group-hover:bg-black/65'
            }`}
          >
            <Bookmark className={`w-4.5 h-4.5 ${bite.is_saved ? 'fill-white' : ''}`} />
          </span>
          <span className="text-[10px] font-bold text-white drop-shadow">{bite.is_saved ? 'Saved' : 'Save'}</span>
        </button>

        <button
          type="button"
          onClick={onShare}
          aria-label="Share bite"
          className="flex flex-col items-center gap-0.5 group"
        >
          <span className="w-10 h-10 rounded-full bg-black/45 border border-white/15 text-white flex items-center justify-center backdrop-blur-md group-hover:bg-black/65 transition">
            <Share2 className="w-4.5 h-4.5" />
          </span>
          <span className="text-[10px] font-bold text-white drop-shadow">Share</span>
        </button>

        <button
          type="button"
          onClick={onOpenRestaurant}
          aria-label={`Visit ${bite.restaurant.restaurant_name}`}
          className="flex flex-col items-center gap-0.5 group"
        >
          <span className="w-10 h-10 rounded-full bg-black/45 border border-white/15 text-white flex items-center justify-center backdrop-blur-md group-hover:bg-[#FC8019] group-hover:border-[#FC8019] transition">
            <Store className="w-4.5 h-4.5" />
          </span>
          <span className="text-[10px] font-bold text-white drop-shadow">Menu</span>
        </button>

        <button
          type="button"
          onClick={onOpenWhy}
          aria-label="Why this Bite"
          className="flex flex-col items-center gap-0.5 group"
        >
          <span className="w-10 h-10 rounded-full bg-black/45 border border-white/15 text-[#FC8019] flex items-center justify-center backdrop-blur-md group-hover:bg-black/65 transition">
            <Sparkles className="w-4.5 h-4.5" />
          </span>
          <span className="text-[10px] font-bold text-white drop-shadow">Why?</span>
        </button>

        <button
          type="button"
          onClick={onOpenMore}
          aria-label="More options"
          className="flex flex-col items-center gap-0.5 group"
        >
          <span className="w-10 h-10 rounded-full bg-black/45 border border-white/15 text-white flex items-center justify-center backdrop-blur-md group-hover:bg-black/65 transition">
            <MoreVertical className="w-4.5 h-4.5" />
          </span>
        </button>
      </div>

      {/* Bottom Commerce Overlay */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-3.5 pr-16 flex flex-col gap-1.5">
        {/* Badges row */}
        <div className="flex flex-wrap items-center gap-1.5">
          {bite.campus_trend && (
            <span className="px-2 py-0.5 rounded-md bg-[#FC8019] text-white text-[10px] font-extrabold uppercase tracking-wide shadow">
              Trending on Campus
            </span>
          )}
          {bite.student_reward && (
            <span className="px-2 py-0.5 rounded-md bg-[#16845B] text-white text-[10px] font-extrabold tracking-wide shadow">
              {bite.student_reward.label}
            </span>
          )}
          {!isRealVideo && (
            <span className="px-2 py-0.5 rounded-md bg-black/55 border border-white/15 text-zinc-200 text-[10px] font-semibold backdrop-blur-sm">
              Photo Preview
            </span>
          )}
        </div>

        {/* Multi-product shoppable tray pill */}
        {bite.tagged_products.length > 1 && (
          <button
            type="button"
            onClick={onOpenProducts}
            className="self-start flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white text-[11px] font-bold transition"
          >
            <ShoppingBag className="w-3 h-3 text-[#FC8019]" />
            <span>{bite.tagged_products.length} products in this Bite</span>
            <ChevronRight className="w-3 h-3" />
          </button>
        )}

        {/* Clickable Restaurant Row (Shortcut A: Direct Restaurant Access) */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/95">
          <button
            type="button"
            onClick={onOpenRestaurant}
            className="inline-flex items-center gap-1 font-extrabold text-white hover:text-[#FC8019] underline decoration-white/40 underline-offset-2 transition"
          >
            <Store className="w-3.5 h-3.5 text-[#FC8019]" />
            <span>{bite.restaurant.restaurant_name}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <span className="text-white/40">·</span>
          <span className="inline-flex items-center gap-0.5 font-bold text-emerald-300">
            <Star className="w-3 h-3 fill-emerald-300" />
            {bite.restaurant.rating?.toFixed(1) ?? '4.3'}
          </span>
          <span className="text-white/40">·</span>
          <span
            title={bite.delivery.method_note}
            className="inline-flex items-center gap-1 font-semibold text-zinc-200"
          >
            <Clock className="w-3 h-3 text-[#FC8019]" />
            {bite.delivery.estimated_delivery_minutes != null
              ? `${bite.delivery.estimated_delivery_minutes} min`
              : 'ETA N/A'}
          </span>
        </div>

        {/* Dish Title & Price */}
        <button type="button" onClick={onOpenProducts} className="text-left group">
          <div className="flex items-center gap-2">
            <VegNonVegIcon type={bite.dish.dietary_type} />
            <h2 className="text-xl font-extrabold text-white leading-tight drop-shadow-sm group-hover:text-[#FC8019] transition">
              {bite.dish.dish_name}
            </h2>
          </div>
          {bite.dish.description && (
            <p className="text-xs text-zinc-200/90 line-clamp-2 mt-0.5 leading-snug">
              {bite.dish.description}
            </p>
          )}
        </button>

        {/* Primary & Secondary CTAs */}
        <div className="flex items-center gap-2.5 mt-1">
          {cartQty > 0 ? (
            <div className="flex items-center justify-between bg-[#FC8019] text-white rounded-2xl px-3 py-2 min-w-[144px] shadow-lg shadow-[#FC8019]/30">
              <button
                type="button"
                onClick={onDecrement}
                aria-label="Decrease quantity"
                className="p-1 rounded-lg hover:bg-black/15"
              >
                <Minus className="w-4 h-4 stroke-[2.5]" />
              </button>
              <span className="text-sm font-black px-2">
                {cartQty} · ₹{bite.dish.price * cartQty}
              </span>
              <button
                type="button"
                onClick={onIncrement}
                aria-label="Increase quantity"
                className="p-1 rounded-lg hover:bg-black/15"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onAdd}
              className="flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-2xl bg-[#FC8019] hover:bg-[#E85D04] active:scale-[0.98] text-white font-extrabold text-sm shadow-lg shadow-[#FC8019]/35 transition"
            >
              <Plus className="w-4 h-4 stroke-[2.75]" />
              <span>ADD ₹{bite.dish.price}</span>
              {bite.dish.original_price && bite.dish.original_price > bite.dish.price && (
                <span className="text-xs font-medium text-white/75 line-through ml-0.5">
                  ₹{bite.dish.original_price}
                </span>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenRestaurant}
            className="px-3.5 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-xs font-bold transition whitespace-nowrap"
          >
            View Restaurant
          </button>
        </div>

        {/* Swipe cue on first card */}
        {isFirst && (
          <div className="flex items-center gap-1 text-[10px] font-semibold text-white/60 mt-0.5">
            <ArrowUp className="w-3 h-3 animate-bounce" />
            <span>Swipe up for next Bite</span>
          </div>
        )}
      </div>
    </section>
  );
};
