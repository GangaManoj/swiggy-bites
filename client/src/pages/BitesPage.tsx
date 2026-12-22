import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  MapPin,
  Search,
  Volume2,
  VolumeX,
  X,
  ChevronUp,
  ChevronDown,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../stores/appStore';
import { api } from '../services/api';
import { RankedBiteItem, ParsedIntent } from '../types';
import { BiteCard } from '../components/bites/BiteCard';
import { IntentChips } from '../components/bites/IntentChips';
import { ProductSheet } from '../components/bites/ProductSheet';
import { WhyThisBiteSheet } from '../components/bites/WhyThisBiteSheet';
import { MoreOptionsSheet } from '../components/bites/MoreOptionsSheet';

export const BitesPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    sessionId,
    customerId,
    campusId,
    campuses,
    simulatedHour,
    occasion,
    muted,
    setMuted,
    filters,
    setFilters,
    resetFilters,
    activeBiteIndex,
    setActiveBiteIndex,
    activeBitesTab,
    setActiveBitesTab,
    cart,
    handleAddToCart,
    updateCartQty,
    logEvent,
    markDiscoveryEntered,
    showToast,
    dataVersion,
    setActiveFeedItems,
  } = useApp();

  const [items, setItems] = useState<RankedBiteItem[]>([]);
  const [parsedIntent, setParsedIntent] = useState<ParsedIntent | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [searchDraft, setSearchDraft] = useState<string>(filters.searchQuery);

  const [productSheetBite, setProductSheetBite] = useState<RankedBiteItem | null>(null);
  const [whyBite, setWhyBite] = useState<RankedBiteItem | null>(null);
  const [moreBite, setMoreBite] = useState<RankedBiteItem | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const restoredRef = useRef<boolean>(false);
  const lastLoggedIndexRef = useRef<number>(activeBiteIndex);

  useEffect(() => {
    markDiscoveryEntered('bites');
  }, [markDiscoveryEntered]);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getBitesFeed({
        customerId,
        campusId,
        filters: {
          ...filters,
          trendingOnly: activeBitesTab === 'trending' || filters.trendingOnly,
        },
        simulatedHour,
        occasion,
      });
      setItems(res.items || []);
      setActiveFeedItems(res.items || []);
      setParsedIntent(res.parsed_intent || null);
    } catch (e) {
      console.error('Failed loading Bites feed', e);
    } finally {
      setLoading(false);
    }
  }, [customerId, campusId, filters, activeBitesTab, simulatedHour, occasion, dataVersion, setActiveFeedItems]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  // Handle deep-linked ?bite=BITE_ID from Share
  useEffect(() => {
    const deepBiteId = searchParams.get('bite');
    if (deepBiteId && items.length > 0) {
      const idx = items.findIndex((i) => i.bite_id === deepBiteId);
      if (idx >= 0) {
        setActiveBiteIndex(idx);
        restoredRef.current = false;
      }
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, items, setActiveBiteIndex, setSearchParams]);

  // Restore scroll position cleanly when returning from Restaurant page
  useEffect(() => {
    const el = containerRef.current;
    if (!el || items.length === 0) return;
    const clampedIdx = Math.min(activeBiteIndex, items.length - 1);
    if (!restoredRef.current) {
      restoredRef.current = true;
      lastLoggedIndexRef.current = clampedIdx;
      el.scrollTo({ top: clampedIdx * el.clientHeight, behavior: 'auto' });
    }
  }, [items, activeBiteIndex]);

  // IntersectionObserver for active Bite detection
  useEffect(() => {
    const el = containerRef.current;
    if (!el || items.length === 0) return;

    const cards = Array.from(el.querySelectorAll<HTMLElement>('[data-bite-id]'));
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const biteId = entry.target.getAttribute('data-bite-id');
            const idx = items.findIndex((i) => i.bite_id === biteId);
            if (idx >= 0 && idx !== lastLoggedIndexRef.current) {
              const prev = lastLoggedIndexRef.current;
              lastLoggedIndexRef.current = idx;
              setActiveBiteIndex(idx);
              logEvent('bite_swiped', {
                bite_id: items[idx].bite_id,
                dish_id: items[idx].dish_id,
                restaurant_id: items[idx].restaurant_id,
                metadata: { from_index: prev, to_index: idx },
              });
              logEvent('bite_impression', {
                bite_id: items[idx].bite_id,
                dish_id: items[idx].dish_id,
                restaurant_id: items[idx].restaurant_id,
              });
            }
          }
        }
      },
      { root: el, threshold: 0.65 }
    );

    cards.forEach((c) => obs.observe(c));
    return () => obs.disconnect();
  }, [items, setActiveBiteIndex, logEvent]);

  const scrollToIndex = useCallback(
    (nextIdx: number) => {
      const el = containerRef.current;
      if (!el || items.length === 0) return;
      const clamped = Math.max(0, Math.min(items.length - 1, nextIdx));
      el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
    },
    [items.length]
  );

  // Keyboard ArrowUp / ArrowDown navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (productSheetBite || whyBite || moreBite || searchOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeBiteIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeBiteIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeBiteIndex, scrollToIndex, productSheetBite, whyBite, moreBite, searchOpen]);

  const activeCampus = campuses.find((c) => c.campus_id === campusId);

  const getCartQtyForDish = (dishId: string) => {
    if (!cart) return { qty: 0, cartItemId: null as string | null };
    const matched = cart.items.filter((i) => i.dish_id === dishId);
    const qty = matched.reduce((s, i) => s + i.quantity, 0);
    return { qty, cartItemId: matched[0]?.cart_item_id ?? null };
  };

  const handleToggleSave = async (bite: RankedBiteItem) => {
    const res = await api.toggleSaveBite({
      customerId,
      biteId: bite.bite_id,
      dishId: bite.dish_id,
      sessionId,
      discoveryMode: 'bites',
    });
    setItems((prev) => prev.map((it) => (it.bite_id === bite.bite_id ? { ...it, is_saved: res.saved } : it)));
    showToast(res.saved ? `Saved ${bite.dish.dish_name}` : 'Removed from Saved Bites');
  };

  const handleShare = async (bite: RankedBiteItem) => {
    const shareUrl = `${window.location.origin}/bites?bite=${encodeURIComponent(bite.bite_id)}`;
    const shareText = `${bite.dish.dish_name} from ${bite.restaurant.restaurant_name} · ₹${bite.dish.price} on Swiggy Bites (local prototype link)`;
    logEvent('dish_shared', {
      bite_id: bite.bite_id,
      dish_id: bite.dish_id,
      restaurant_id: bite.restaurant_id,
    });
    if (navigator.share) {
      try {
        await navigator.share({ title: bite.dish.dish_name, text: shareText, url: shareUrl });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} — ${shareUrl}`);
      showToast('Copied local Bite link to clipboard');
    } catch {
      showToast(`Share ready: ${bite.dish.dish_name} (₹${bite.dish.price})`);
    }
  };

  const handleDismiss = async (
    bite: RankedBiteItem,
    reason: 'not_interested' | 'hide_restaurant' | 'fewer_like_this' | 'report'
  ) => {
    await api.dismissBite({
      customerId,
      biteId: bite.bite_id,
      dishId: bite.dish_id,
      restaurantId: bite.restaurant_id,
      reason,
      sessionId,
    });
    showToast(
      reason === 'report'
        ? 'Moderation event logged locally'
        : reason === 'hide_restaurant'
        ? `Hidden ${bite.restaurant.restaurant_name}`
        : 'Feed updated based on your feedback'
    );
    restoredRef.current = false;
    loadFeed();
  };

  const handleOpenRestaurant = (bite: RankedBiteItem) => {
    logEvent('restaurant_opened', {
      bite_id: bite.bite_id,
      dish_id: bite.dish_id,
      restaurant_id: bite.restaurant_id,
    });
    navigate(`/restaurant/${bite.restaurant_id}?fromBites=1&dish=${bite.dish_id}`);
  };

  return (
    <div className="relative flex-1 bg-[#101010] overflow-hidden flex flex-col">
      {/* Top Overlay Header */}
      <header className="absolute inset-x-0 top-0 z-30 pt-2.5 pb-1 pointer-events-none">
        <div className="pointer-events-auto px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base font-black tracking-tight text-white">
              SWIGGY <span className="text-[#FC8019]">BITES</span>
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/45 border border-white/15 text-[10px] font-semibold text-zinc-200 backdrop-blur-md truncate max-w-[125px]">
              <MapPin className="w-2.5 h-2.5 text-[#FC8019] shrink-0" />
              <span className="truncate">{activeCampus?.campus_name || 'Campus Hostel'}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((s) => !s)}
              aria-label="Search food intent"
              className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border transition ${
                searchOpen || filters.searchQuery
                  ? 'bg-[#FC8019] border-[#FC8019] text-white'
                  : 'bg-black/45 border-white/20 text-white hover:bg-black/65'
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMuted(!muted)}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              className="w-8 h-8 rounded-full bg-black/45 border border-white/20 text-white flex items-center justify-center backdrop-blur-md hover:bg-black/65 transition"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* For You / Campus Trending tabs */}
        <div className="pointer-events-auto flex items-center justify-center gap-5 mt-1">
          <button
            type="button"
            onClick={() => {
              setActiveBitesTab('for_you');
              setActiveBiteIndex(0);
              restoredRef.current = false;
            }}
            className={`text-xs font-extrabold pb-0.5 border-b-2 transition ${
              activeBitesTab === 'for_you'
                ? 'text-white border-[#FC8019]'
                : 'text-white/60 border-transparent hover:text-white'
            }`}
          >
            For You
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveBitesTab('trending');
              setActiveBiteIndex(0);
              restoredRef.current = false;
            }}
            className={`text-xs font-extrabold pb-0.5 border-b-2 transition ${
              activeBitesTab === 'trending'
                ? 'text-white border-[#FC8019]'
                : 'text-white/60 border-transparent hover:text-white'
            }`}
          >
            Campus Trending
          </button>
        </div>

        {/* Horizontally scrollable Intent Chips */}
        <div className="pointer-events-auto mt-1">
          <IntentChips
            filters={filters}
            onChange={(patch) => {
              setFilters((prev) => ({ ...prev, ...patch }));
              setActiveBiteIndex(0);
              restoredRef.current = false;
            }}
            onReset={() => {
              resetFilters();
              setSearchDraft('');
              restoredRef.current = false;
            }}
            onFilterEvent={(label, added) => {
              logEvent(added ? 'filter_selected' : 'filter_removed', { metadata: { filter: label } });
            }}
          />
        </div>

        {/* Deterministic Intent Search Drawer */}
        {searchOpen && (
          <div className="pointer-events-auto mx-3 mt-1.5 bg-[#18181B]/95 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 shadow-xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setFilters((prev) => ({ ...prev, searchQuery: searchDraft, competitionPreset: false }));
                setActiveBiteIndex(0);
                restoredRef.current = false;
                logEvent('search_submitted', { metadata: { query: searchDraft } });
                setSearchOpen(false);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder="Tell us what you're craving (e.g. spicy under ₹150)"
                className="flex-1 bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white placeholder:text-zinc-400 focus:outline-none focus:border-[#FC8019]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-[#FC8019] text-white text-xs font-bold"
              >
                Go
              </button>
              <button
                type="button"
                onClick={() => {
                  setSearchDraft('');
                  setFilters((prev) => ({ ...prev, searchQuery: '' }));
                  setSearchOpen(false);
                }}
                aria-label="Clear search"
                className="p-1.5 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[
                'Something spicy under ₹150',
                'Vegetarian dinner in 20 minutes',
                'Biryani for four people',
                'High-protein food',
              ].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setSearchDraft(ex);
                    setFilters((prev) => ({ ...prev, searchQuery: ex, competitionPreset: false }));
                    setActiveBiteIndex(0);
                    restoredRef.current = false;
                    setSearchOpen(false);
                  }}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-zinc-200 hover:bg-[#FC8019]/30"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Rule-based Intent Parser explanation pill */}
        {parsedIntent && parsedIntent.appliedRules.length > 0 && (
          <div className="pointer-events-auto mx-3 mt-1 px-3 py-1 rounded-xl bg-black/65 border border-[#FC8019]/40 text-[10px] text-zinc-200 flex items-center justify-between gap-2 backdrop-blur-md">
            <span className="truncate">
              <strong className="text-[#FC8019]">Rule Parser:</strong> {parsedIntent.appliedRules.join(' · ')}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchDraft('');
                setFilters((prev) => ({ ...prev, searchQuery: '' }));
              }}
              className="text-zinc-300 hover:text-white shrink-0 font-bold"
            >
              Clear
            </button>
          </div>
        )}
      </header>

      {/* Accessible Up/Down Buttons for Desktop Judges */}
      {items.length > 1 && (
        <div className="hidden sm:flex flex-col gap-1 absolute right-3 top-1/2 -translate-y-1/2 z-20">
          <button
            type="button"
            disabled={activeBiteIndex === 0}
            onClick={() => scrollToIndex(activeBiteIndex - 1)}
            aria-label="Previous Bite"
            className="w-7 h-7 rounded-full bg-black/40 border border-white/15 text-white disabled:opacity-25 flex items-center justify-center hover:bg-black/70"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={activeBiteIndex >= items.length - 1}
            onClick={() => scrollToIndex(activeBiteIndex + 1)}
            aria-label="Next Bite"
            className="w-7 h-7 rounded-full bg-black/40 border border-white/15 text-white disabled:opacity-25 flex items-center justify-center hover:bg-black/70"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Vertical Scroll-Snap Reels Feed */}
      <div
        ref={containerRef}
        className="reels-snap-container flex-1 w-full h-full overflow-y-scroll no-scrollbar"
      >
        {loading ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-white/80 gap-2">
            <Sparkles className="w-7 h-7 text-[#FC8019] animate-pulse" />
            <p className="text-xs font-semibold">Ranking Bites with Campus Taste Graph…</p>
          </div>
        ) : items.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center px-6 text-white gap-3">
            <p className="text-base font-extrabold">No Bites match these strict filters</p>
            <p className="text-xs text-zinc-400">
              Your budget, ETA, or dietary constraints filtered out all available items in this zone.
            </p>
            <button
              type="button"
              onClick={() => {
                resetFilters();
                setSearchDraft('');
                setActiveBitesTab('for_you');
              }}
              className="px-4 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
            </button>
          </div>
        ) : (
          items.map((bite, idx) => {
            const { qty, cartItemId } = getCartQtyForDish(bite.dish_id);
            return (
              <BiteCard
                key={bite.bite_id}
                bite={bite}
                isActive={idx === activeBiteIndex}
                isNear={Math.abs(idx - activeBiteIndex) <= 2}
                isFirst={idx === 0}
                muted={muted}
                cartQty={qty}
                onAdd={() =>
                  handleAddToCart({
                    dishId: bite.dish_id,
                    dishName: bite.dish.dish_name,
                    price: bite.dish.price,
                    dietaryType: bite.dish.dietary_type,
                    requiresCustomisation: bite.dish.requires_customisation,
                    customisationSchema: bite.dish.customisation_schema,
                    biteId: bite.bite_id,
                    restaurantId: bite.restaurant_id,
                    modeOverride: 'bites',
                  })
                }
                onIncrement={() => {
                  if (cartItemId) updateCartQty(cartItemId, qty + 1);
                }}
                onDecrement={() => {
                  if (cartItemId) updateCartQty(cartItemId, Math.max(0, qty - 1));
                }}
                onOpenRestaurant={() => handleOpenRestaurant(bite)}
                onToggleSave={() => handleToggleSave(bite)}
                onShare={() => handleShare(bite)}
                onOpenWhy={() => {
                  logEvent('dish_details_opened', { bite_id: bite.bite_id, dish_id: bite.dish_id });
                  setWhyBite(bite);
                }}
                onOpenMore={() => setMoreBite(bite)}
                onOpenProducts={() => {
                  logEvent('dish_details_opened', { bite_id: bite.bite_id, dish_id: bite.dish_id });
                  setProductSheetBite(bite);
                }}
              />
            );
          })
        )}
      </div>

      {/* Bottom Sheets */}
      <ProductSheet
        bite={productSheetBite}
        onClose={() => setProductSheetBite(null)}
        onOpenRestaurant={(rid) => {
          logEvent('restaurant_opened', { restaurant_id: rid, bite_id: productSheetBite?.bite_id });
          navigate(`/restaurant/${rid}?fromBites=1`);
        }}
        onAddProduct={(prod) => {
          handleAddToCart({
            dishId: prod.dish_id,
            dishName: prod.dish_name,
            price: prod.price,
            dietaryType: prod.dietary_type,
            requiresCustomisation: prod.requires_customisation,
            customisationSchema: prod.customisation_schema,
            biteId: productSheetBite?.bite_id,
            restaurantId: productSheetBite?.restaurant_id,
            modeOverride: 'bites',
          });
        }}
        onAddEntireMeal={async () => {
          if (!productSheetBite) return;
          for (const prod of productSheetBite.tagged_products) {
            if (!prod.requires_customisation) {
              await handleAddToCart({
                dishId: prod.dish_id,
                dishName: prod.dish_name,
                price: prod.price,
                dietaryType: prod.dietary_type,
                biteId: productSheetBite.bite_id,
                restaurantId: productSheetBite.restaurant_id,
                modeOverride: 'bites',
              });
            }
          }
        }}
      />

      <WhyThisBiteSheet bite={whyBite} onClose={() => setWhyBite(null)} />

      <MoreOptionsSheet
        bite={moreBite}
        onClose={() => setMoreBite(null)}
        onSelectReason={(reason) => {
          if (moreBite) handleDismiss(moreBite, reason);
        }}
      />
    </div>
  );
};
