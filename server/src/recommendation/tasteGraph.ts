import Database from 'better-sqlite3';
import { getDeliveryEstimate, DeliveryEstimateResult } from '../delivery/deliveryService.js';
import { parseFoodIntent, ParsedIntent } from './intentParser.js';

export interface FeedFilters {
  customerId?: string;
  campusId?: string;
  maxBudget?: number | null;
  maxEta?: number | null;
  dietary?: 'veg' | 'non-veg' | 'egg' | null;
  proteinMode?: boolean;
  lateNight?: boolean;
  examNight?: boolean;
  matchNight?: boolean;
  groupSize?: number | null;
  sweetMode?: boolean;
  trendingOnly?: boolean;
  dineoutOnly?: boolean;
  searchQuery?: string;
  simulatedHour?: number;
  occasion?: string;
  competitionPreset?: boolean;
}

export interface ScoreComponentBreakdown {
  key: 'taste' | 'budget' | 'eta' | 'context' | 'campus' | 'quality' | 'exploration';
  label: string;
  baseWeight: number;
  effectiveWeight: number;
  rawScore: number | null; // null when signal is unavailable
  available: boolean;
  reason: string | null;
}

export interface TaggedProductItem {
  dish_id: string;
  dish_name: string;
  price: number;
  original_price: number | null;
  dietary_type: string;
  image_url: string | null;
  requires_customisation: boolean;
  customisation_schema: any;
  is_primary: boolean;
}

export interface RankedBiteItem {
  bite_id: string;
  dish_id: string;
  restaurant_id: string;
  media_type: 'video' | 'image';
  video_url: string | null;
  poster_url: string | null;
  duration_seconds: number | null;
  aspect_ratio: string;
  caption: string | null;
  media_source: string | null;
  is_dineout: boolean;
  dish: {
    dish_id: string;
    dish_name: string;
    description: string | null;
    category: string | null;
    cuisine: string;
    price: number;
    original_price: number | null;
    image_url: string | null;
    dietary_type: string;
    availability: boolean;
    spice_level: string | null;
    protein_estimate: number | null;
    serves: number;
    requires_customisation: boolean;
    customisation_schema: any;
    is_sweet: boolean;
    is_late_night: boolean;
    rating: number | null;
  };
  restaurant: {
    restaurant_id: string;
    restaurant_name: string;
    cuisine: string;
    rating: number | null;
    delivery_zone: string;
    is_open: boolean;
    accepts_orders: boolean;
    image_url: string | null;
    cost_for_two: number | null;
    distance_km: number | null;
    dineout_available: boolean;
    dineout_offer: string | null;
  };
  delivery: DeliveryEstimateResult;
  campus_trend: {
    order_count: number;
    unique_customer_count: number;
    repeat_order_count: number;
    trend_score: number;
    time_window: string;
    label: string;
  } | null;
  student_reward: {
    reward_id: string;
    discount_type: 'FLAT' | 'PERCENT';
    discount_value: number;
    label: string;
    eligibility: string;
  } | null;
  tagged_products: TaggedProductItem[];
  is_saved: boolean;
  bite_score: number;
  score_breakdown: ScoreComponentBreakdown[];
  explanations: string[];
}

export interface FeedResult {
  items: RankedBiteItem[];
  customer: {
    customer_id: string;
    anonymous_display_label: string;
    customer_segment: string | null;
    dietary_preference: string | null;
    budget_preference: number | null;
    preferred_cuisines: string | null;
    student_reward_eligible: boolean;
    has_history: boolean;
  } | null;
  campus: {
    campus_id: string;
    campus_name: string;
    city: string;
    delivery_zone: string;
  } | null;
  parsed_intent: ParsedIntent | null;
  applied_constraints: string[];
  total_eligible_before_diversity: number;
}

const BASE_WEIGHTS = {
  taste: 0.25,
  budget: 0.20,
  eta: 0.15,
  context: 0.15,
  campus: 0.10,
  quality: 0.10,
  exploration: 0.05,
};

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

export function getRankedBitesFeed(db: Database.Database, filters: FeedFilters): FeedResult {
  const customerId = filters.customerId || 'CUST_ARJUN';
  const customer = db
    .prepare(`SELECT * FROM customers WHERE customer_id = ?`)
    .get(customerId) as any;

  const campusId = filters.campusId || customer?.campus_id || 'CAMP01';
  const campus = db
    .prepare(`SELECT * FROM campuses WHERE campus_id = ?`)
    .get(campusId) as any;

  const simHourRow = db
    .prepare(`SELECT value FROM app_state WHERE key = 'simulated_hour'`)
    .get() as { value: string } | undefined;
  const simulatedHour =
    filters.simulatedHour !== undefined
      ? filters.simulatedHour
      : simHourRow
      ? parseInt(simHourRow.value, 10)
      : 23;

  // Parse natural-language search query if present
  let parsedIntent: ParsedIntent | null = null;
  if (filters.searchQuery && filters.searchQuery.trim().length > 0) {
    parsedIntent = parseFoodIntent(filters.searchQuery);
  }

  // Combine explicit filters with parsed intent
  const effectiveMaxBudget = filters.maxBudget ?? parsedIntent?.maxBudget ?? null;
  const effectiveMaxEta = filters.maxEta ?? parsedIntent?.maxEta ?? null;
  const effectiveDietary =
    filters.dietary ??
    parsedIntent?.dietary ??
    (customer?.dietary_preference === 'veg' ? 'veg' : null);
  const effectiveProtein = Boolean(filters.proteinMode || parsedIntent?.proteinMode);
  const effectiveLateNight = Boolean(filters.lateNight || filters.examNight || parsedIntent?.lateNight);
  const effectiveMatchNight = Boolean(filters.matchNight);
  const effectiveGroupSize = filters.groupSize ?? parsedIntent?.groupSize ?? (effectiveMatchNight ? 3 : null);
  const effectiveSweet = Boolean(filters.sweetMode || parsedIntent?.sweetMode);
  const effectiveDineout = Boolean(filters.dineoutOnly);

  const appliedConstraints: string[] = [];
  if (campus) appliedConstraints.push(`Delivery Zone: ${campus.delivery_zone}`);
  if (effectiveDietary === 'veg') appliedConstraints.push('Strict Vegetarian Only');
  if (effectiveMaxBudget !== null) appliedConstraints.push(`Item Price <= ₹${effectiveMaxBudget}`);
  if (effectiveMaxEta !== null) appliedConstraints.push(`ETA <= ${effectiveMaxEta} min`);
  if (effectiveProtein) appliedConstraints.push('Protein Mode (>= 18g)');
  if (effectiveSweet) appliedConstraints.push('Sweet Cravings');
  if (effectiveGroupSize !== null) appliedConstraints.push(`Serves >= ${effectiveGroupSize}`);
  if (effectiveLateNight) appliedConstraints.push('Late Night / Exam Friendly');
  if (effectiveDineout) appliedConstraints.push('Dineout Venues Only');

  // Customer preferences & history signals
  const prefRows = db
    .prepare(`SELECT cuisine, preference_score, average_spend FROM customer_preferences WHERE customer_id = ?`)
    .all(customerId) as Array<{ cuisine: string; preference_score: number; average_spend: number | null }>;
  const prefMap = new Map(prefRows.map((p) => [p.cuisine.toLowerCase(), p]));

  const pastDishRows = db
    .prepare(
      `SELECT DISTINCT oi.dish_id FROM orders o JOIN order_items oi ON oi.order_id = o.order_id WHERE o.customer_id = ?`
    )
    .all(customerId) as Array<{ dish_id: string }>;
  const orderedDishSet = new Set(pastDishRows.map((r) => r.dish_id));
  const hasHistory = prefRows.length > 0 || orderedDishSet.size > 0;

  // Saved & interaction feedback signals
  const savedRows = db
    .prepare(`SELECT bite_id, dish_id FROM saved_bites WHERE customer_id = ?`)
    .all(customerId) as Array<{ bite_id: string; dish_id: string }>;
  const savedBiteSet = new Set(savedRows.map((s) => s.bite_id));
  const savedDishSet = new Set(savedRows.map((s) => s.dish_id));

  const recentPositiveInteractions = db
    .prepare(
      `SELECT dish_id, event_type FROM user_interactions WHERE customer_id = ? AND event_type IN ('dish_saved', 'cart_add', 'demo_order_completed')`
    )
    .all(customerId) as Array<{ dish_id: string | null; event_type: string }>;
  const boostedDishSet = new Set(recentPositiveInteractions.map((i) => i.dish_id).filter(Boolean) as string[]);

  // Dismissed items / hidden restaurants
  const dismissedRows = db
    .prepare(`SELECT bite_id, dish_id, restaurant_id, reason FROM dismissed_items WHERE customer_id = ?`)
    .all(customerId) as Array<{
    bite_id: string | null;
    dish_id: string | null;
    restaurant_id: string | null;
    reason: string;
  }>;
  const dismissedBites = new Set(dismissedRows.filter((d) => d.reason !== 'fewer_like_this').map((d) => d.bite_id).filter(Boolean));
  const hiddenRestaurants = new Set(
    dismissedRows.filter((d) => d.reason === 'hide_restaurant').map((d) => d.restaurant_id).filter(Boolean)
  );
  const deprioritisedCuisines = new Set<string>();
  for (const d of dismissedRows.filter((x) => x.reason === 'fewer_like_this')) {
    if (d.dish_id) {
      const dr = db.prepare(`SELECT cuisine FROM dishes WHERE dish_id = ?`).get(d.dish_id) as { cuisine: string } | undefined;
      if (dr) deprioritisedCuisines.add(dr.cuisine.toLowerCase());
    }
  }

  // Fetch all active Bites joined with dish and restaurant
  const rawBites = db
    .prepare(
      `SELECT
        b.*,
        d.dish_name, d.description, d.category, d.cuisine AS dish_cuisine, d.price, d.original_price,
        d.image_url AS dish_image_url, d.dietary_type, d.availability, d.spice_level,
        d.protein_estimate, d.serves, d.requires_customisation, d.customisation_schema,
        d.is_sweet, d.is_late_night, d.rating AS dish_rating,
        r.restaurant_name, r.cuisine AS restaurant_cuisine, r.rating AS restaurant_rating,
        r.delivery_zone, r.is_open, r.accepts_orders, r.image_url AS restaurant_image_url,
        r.cost_for_two, r.distance_km, r.dineout_available, r.dineout_offer
       FROM bites_media b
       JOIN dishes d ON d.dish_id = b.dish_id
       JOIN restaurants r ON r.restaurant_id = b.restaurant_id
       WHERE b.active = 1`
    )
    .all() as any[];

  const scoredItems: RankedBiteItem[] = [];

  for (const row of rawBites) {
    // HARD CONSTRAINTS
    if (effectiveDineout) {
      if (!row.is_dineout && !row.dineout_available) continue;
    } else {
      if (row.is_dineout) continue;
    }

    if (!row.availability || !row.is_open || !row.accepts_orders) continue;
    if (campus && row.delivery_zone !== campus.delivery_zone) continue;
    if (dismissedBites.has(row.bite_id)) continue;
    if (hiddenRestaurants.has(row.restaurant_id)) continue;

    // Dietary constraint
    if (effectiveDietary === 'veg' && row.dietary_type !== 'veg') continue;
    if (effectiveDietary === 'egg' && row.dietary_type === 'non-veg') continue;
    if (effectiveDietary === 'non-veg' && row.dietary_type !== 'non-veg') continue;

    // Budget constraint (item price)
    if (effectiveMaxBudget !== null && row.price > effectiveMaxBudget) continue;

    // Protein / Sweet / Group / Late-night hard filters
    if (effectiveProtein && (row.protein_estimate ?? 0) < 18) continue;
    if (effectiveSweet && !row.is_sweet) continue;
    if (effectiveGroupSize !== null && (row.serves ?? 1) < effectiveGroupSize && row.category !== 'Combos') continue;
    if (filters.lateNight && !row.is_late_night) continue;

    // Spice filter from intent search
    if (parsedIntent?.spiceLevel === 'hot' && row.spice_level !== 'hot' && row.spice_level !== 'medium') continue;

    // Search query keyword / cuisine match when no structured filters captured it
    if (parsedIntent && parsedIntent.keywords.length > 0) {
      const hay = `${row.dish_name} ${row.description ?? ''} ${row.dish_cuisine} ${row.category ?? ''} ${row.restaurant_name}`.toLowerCase();
      const cuisineHit =
        parsedIntent.cuisines.length > 0 &&
        parsedIntent.cuisines.some((c) => row.dish_cuisine.toLowerCase().includes(c.toLowerCase()) || row.dish_name.toLowerCase().includes(c.toLowerCase()));
      const kwHit = parsedIntent.keywords.some((kw) => hay.includes(kw));
      if (parsedIntent.cuisines.length > 0 && !cuisineHit && !kwHit) continue;
      if (parsedIntent.cuisines.length === 0 && parsedIntent.appliedRules.length === 0 && !kwHit) continue;
    }

    // Delivery ETA constraint
    const delivery = getDeliveryEstimate(db, row.restaurant_id, campusId, simulatedHour);
    if (effectiveMaxEta !== null) {
      if (delivery.estimated_delivery_minutes === null || delivery.estimated_delivery_minutes > effectiveMaxEta) {
        continue;
      }
    }

    // Campus trend lookup (aggregate threshold: order_count >= 2)
    const trendRow = db
      .prepare(
        `SELECT * FROM campus_trends WHERE campus_id = ? AND dish_id = ? ORDER BY order_count DESC LIMIT 1`
      )
      .get(campusId, row.dish_id) as any;
    const campusTrend =
      trendRow && trendRow.order_count >= 2
        ? {
            order_count: trendRow.order_count,
            unique_customer_count: trendRow.unique_customer_count,
            repeat_order_count: trendRow.repeat_order_count,
            trend_score: trendRow.trend_score,
            time_window: trendRow.time_window,
            label: `${trendRow.order_count} campus orders (${trendRow.time_window.replace(/_/g, ' ').toLowerCase()})`,
          }
        : null;

    if (filters.trendingOnly && (!campusTrend || campusTrend.trend_score < 0.25)) {
      continue;
    }

    // Student reward lookup
    let studentReward: RankedBiteItem['student_reward'] = null;
    if (customer?.student_reward_eligible) {
      const rw = db
        .prepare(
          `SELECT * FROM student_rewards
           WHERE (restaurant_id = ? OR dish_id = ?)
             AND (customer_id = ? OR customer_id IS NULL)
           LIMIT 1`
        )
        .get(row.restaurant_id, row.dish_id, customerId) as any;
      if (rw) {
        studentReward = {
          reward_id: rw.reward_id,
          discount_type: rw.discount_type,
          discount_value: rw.discount_value,
          label: rw.label || `Student Rewards: ${rw.discount_type === 'FLAT' ? `₹${rw.discount_value}` : `${rw.discount_value}%`} OFF`,
          eligibility: rw.eligibility,
        };
      }
    }

    // 7-SIGNAL BITE SCORE WITH WEIGHT RENORMALISATION
    const components: Array<{
      key: ScoreComponentBreakdown['key'];
      label: string;
      baseWeight: number;
      rawScore: number | null;
      reason: string | null;
    }> = [];

    // 1. Taste affinity
    const cuisinePref = prefMap.get(String(row.dish_cuisine).toLowerCase());
    const preferredList = (customer?.preferred_cuisines ?? '')
      .toLowerCase()
      .split(',')
      .map((s: string) => s.trim())
      .filter(Boolean);
    const explicitCuisineMatch = preferredList.some((c: string) =>
      String(row.dish_cuisine).toLowerCase().includes(c) || String(row.category ?? '').toLowerCase().includes(c)
    );
    let tasteRaw: number | null = null;
    let tasteReason: string | null = null;

    if (cuisinePref || explicitCuisineMatch || savedDishSet.has(row.dish_id) || boostedDishSet.has(row.dish_id)) {
      let score = cuisinePref ? clamp01(cuisinePref.preference_score * 2.2) : explicitCuisineMatch ? 0.72 : 0.4;
      if (savedDishSet.has(row.dish_id) || boostedDishSet.has(row.dish_id)) score = clamp01(score + 0.25);
      if (deprioritisedCuisines.has(String(row.dish_cuisine).toLowerCase())) score = clamp01(score - 0.35);
      tasteRaw = score;
      tasteReason = cuisinePref
        ? `Matches your order history in ${row.dish_cuisine}`
        : savedDishSet.has(row.dish_id)
        ? 'Boosted from your saved Bites'
        : `Matches your preference for ${row.dish_cuisine}`;
    } else if (hasHistory) {
      tasteRaw = deprioritisedCuisines.has(String(row.dish_cuisine).toLowerCase()) ? 0.1 : 0.25;
      tasteReason = `Low prior overlap with ${row.dish_cuisine}`;
    }
    components.push({
      key: 'taste',
      label: 'Taste Affinity',
      baseWeight: BASE_WEIGHTS.taste,
      rawScore: tasteRaw,
      reason: tasteReason,
    });

    // 2. Budget fit
    const targetBudget = effectiveMaxBudget ?? customer?.budget_preference ?? null;
    let budgetRaw: number | null = null;
    let budgetReason: string | null = null;
    if (targetBudget !== null && targetBudget > 0) {
      const ratio = row.price / targetBudget;
      budgetRaw = ratio <= 1 ? clamp01(1.05 - ratio * 0.35) : clamp01(1 - (ratio - 1) * 1.5);
      if (row.price <= targetBudget) {
        budgetReason = `Fits your ₹${targetBudget} budget (₹${row.price})`;
      }
    }
    components.push({
      key: 'budget',
      label: 'Budget Fit',
      baseWeight: BASE_WEIGHTS.budget,
      rawScore: budgetRaw,
      reason: budgetReason,
    });

    // 3. ETA fit
    let etaRaw: number | null = null;
    let etaReason: string | null = null;
    if (delivery.estimated_delivery_minutes !== null) {
      etaRaw = clamp01(1 - (delivery.estimated_delivery_minutes - 12) / 28);
      etaReason = `${delivery.source_label}: ${delivery.estimated_delivery_minutes} min`;
    }
    components.push({
      key: 'eta',
      label: 'ETA Fit',
      baseWeight: BASE_WEIGHTS.eta,
      rawScore: etaRaw,
      reason: etaReason,
    });

    // 4. Context fit
    let contextScore = 0.5;
    const contextReasons: string[] = [];
    const isNightHour = simulatedHour >= 21 || simulatedHour < 4;
    if (isNightHour && row.is_late_night) {
      contextScore += 0.3;
      contextReasons.push(`Ideal for ${filters.occasion || 'late-night'} craving`);
    }
    if (effectiveProtein && (row.protein_estimate ?? 0) >= 20) {
      contextScore += 0.25;
      contextReasons.push(`${row.protein_estimate}g protein estimate`);
    }
    if (effectiveMatchNight && (row.serves >= 3 || row.category === 'Combos')) {
      contextScore += 0.3;
      contextReasons.push(`Serves ${row.serves} for group sharing`);
    }
    if (filters.examNight && row.price <= 150 && (delivery.estimated_delivery_minutes ?? 30) <= 25) {
      contextScore += 0.2;
      contextReasons.push('Quick exam-night fuel');
    }
    components.push({
      key: 'context',
      label: 'Context Fit',
      baseWeight: BASE_WEIGHTS.context,
      rawScore: clamp01(contextScore),
      reason: contextReasons.length > 0 ? contextReasons.join(' · ') : `Matches ${filters.occasion || 'current'} session`,
    });

    // 5. Campus momentum
    components.push({
      key: 'campus',
      label: 'Campus Momentum',
      baseWeight: BASE_WEIGHTS.campus,
      rawScore: campusTrend ? clamp01(campusTrend.trend_score) : null,
      reason: campusTrend ? `Popular in ${campus?.campus_name ?? 'campus'} historical dataset (${campusTrend.order_count} orders)` : null,
    });

    // 6. Quality
    const effectiveRating = row.dish_rating ?? row.restaurant_rating ?? null;
    components.push({
      key: 'quality',
      label: 'Quality',
      baseWeight: BASE_WEIGHTS.quality,
      rawScore: effectiveRating !== null ? clamp01((effectiveRating - 3.5) / 1.5) : null,
      reason: effectiveRating !== null ? `Rated ★ ${effectiveRating.toFixed(1)}` : null,
    });

    // 7. Exploration
    const isUnordered = !orderedDishSet.has(row.dish_id);
    components.push({
      key: 'exploration',
      label: 'Discovery / Exploration',
      baseWeight: BASE_WEIGHTS.exploration,
      rawScore: isUnordered ? 0.85 : 0.35,
      reason: isUnordered ? 'Fresh dish discovery for you' : null,
    });

    // Renormalise weights across available signals
    const availableWeightSum = components
      .filter((c) => c.rawScore !== null)
      .reduce((sum, c) => sum + c.baseWeight, 0);

    let totalScore = 0;
    const scoreBreakdown: ScoreComponentBreakdown[] = components.map((c) => {
      const available = c.rawScore !== null;
      const effectiveWeight =
        available && availableWeightSum > 0 ? c.baseWeight / availableWeightSum : 0;
      if (available && c.rawScore !== null) {
        totalScore += effectiveWeight * c.rawScore;
      }
      return {
        key: c.key,
        label: c.label,
        baseWeight: c.baseWeight,
        effectiveWeight: Number(effectiveWeight.toFixed(4)),
        rawScore: c.rawScore !== null ? Number(c.rawScore.toFixed(3)) : null,
        available,
        reason: c.reason,
      };
    });

    const explanations = scoreBreakdown
      .filter((s) => s.available && s.reason && (s.rawScore ?? 0) >= 0.5)
      .sort((a, b) => b.effectiveWeight * (b.rawScore ?? 0) - a.effectiveWeight * (a.rawScore ?? 0))
      .slice(0, 4)
      .map((s) => s.reason as string);

    if (studentReward) {
      explanations.push(`Eligible for ${studentReward.label}`);
    }

    // Parse multi-product tagged dishes
    let taggedIds: string[] = [row.dish_id];
    try {
      if (row.tagged_dish_ids) {
        const parsed = JSON.parse(row.tagged_dish_ids);
        if (Array.isArray(parsed) && parsed.length > 0) {
          taggedIds = parsed;
        }
      }
    } catch {
      taggedIds = [row.dish_id];
    }

    const placeholders = taggedIds.map(() => '?').join(',');
    const taggedRows = db
      .prepare(`SELECT * FROM dishes WHERE dish_id IN (${placeholders}) AND availability = 1`)
      .all(...taggedIds) as any[];
    const taggedMap = new Map(taggedRows.map((d) => [d.dish_id, d]));
    const taggedProducts: TaggedProductItem[] = taggedIds
      .map((id) => taggedMap.get(id))
      .filter(Boolean)
      .map((d) => ({
        dish_id: d.dish_id,
        dish_name: d.dish_name,
        price: d.price,
        original_price: d.original_price,
        dietary_type: d.dietary_type,
        image_url: d.image_url,
        requires_customisation: Boolean(d.requires_customisation),
        customisation_schema: d.customisation_schema ? JSON.parse(d.customisation_schema) : null,
        is_primary: d.dish_id === row.dish_id,
      }));

    scoredItems.push({
      bite_id: row.bite_id,
      dish_id: row.dish_id,
      restaurant_id: row.restaurant_id,
      media_type: row.media_type,
      video_url: row.video_url,
      poster_url: row.poster_url || row.dish_image_url,
      duration_seconds: row.duration_seconds,
      aspect_ratio: row.aspect_ratio || '9:16',
      caption: row.caption,
      media_source: row.source,
      is_dineout: Boolean(row.is_dineout),
      dish: {
        dish_id: row.dish_id,
        dish_name: row.dish_name,
        description: row.description,
        category: row.category,
        cuisine: row.dish_cuisine,
        price: row.price,
        original_price: row.original_price,
        image_url: row.dish_image_url,
        dietary_type: row.dietary_type,
        availability: Boolean(row.availability),
        spice_level: row.spice_level,
        protein_estimate: row.protein_estimate,
        serves: row.serves ?? 1,
        requires_customisation: Boolean(row.requires_customisation),
        customisation_schema: row.customisation_schema ? JSON.parse(row.customisation_schema) : null,
        is_sweet: Boolean(row.is_sweet),
        is_late_night: Boolean(row.is_late_night),
        rating: row.dish_rating,
      },
      restaurant: {
        restaurant_id: row.restaurant_id,
        restaurant_name: row.restaurant_name,
        cuisine: row.restaurant_cuisine,
        rating: row.restaurant_rating,
        delivery_zone: row.delivery_zone,
        is_open: Boolean(row.is_open),
        accepts_orders: Boolean(row.accepts_orders),
        image_url: row.restaurant_image_url,
        cost_for_two: row.cost_for_two,
        distance_km: row.distance_km,
        dineout_available: Boolean(row.dineout_available),
        dineout_offer: row.dineout_offer,
      },
      delivery,
      campus_trend: campusTrend,
      student_reward: studentReward,
      tagged_products: taggedProducts,
      is_saved: savedBiteSet.has(row.bite_id),
      bite_score: Number(totalScore.toFixed(4)),
      score_breakdown: scoreBreakdown,
      explanations,
    });
  }

  // Sort by Bite Score (or Trending score if trendingOnly)
  scoredItems.sort((a, b) => {
    if (filters.trendingOnly) {
      return (b.campus_trend?.trend_score ?? 0) - (a.campus_trend?.trend_score ?? 0);
    }
    return b.bite_score - a.bite_score;
  });

  // Diversity re-ranking: avoid consecutive identical restaurants or cuisines when alternatives exist
  let finalItems = applyDiversityRerank(scoredItems);

  // Deterministic Competition Preset sequence when explicitly triggered:
  // Bite 1: Veg Hakka Noodles (₹119, 22m) -> Bite 2: Chicken Tikka Roll (₹139, 18m) -> Bite 3: Steamed Momos (₹129, 21m)
  if (filters.competitionPreset) {
    const presetOrder = ['DISH_02', 'DISH_01', 'DISH_03'];
    const pinned: RankedBiteItem[] = [];
    const rest: RankedBiteItem[] = [];
    for (const item of finalItems) {
      if (presetOrder.includes(item.dish_id)) pinned.push(item);
      else rest.push(item);
    }
    pinned.sort((a, b) => presetOrder.indexOf(a.dish_id) - presetOrder.indexOf(b.dish_id));
    finalItems = [...pinned, ...rest];
  }

  return {
    items: finalItems,
    customer: customer
      ? {
          customer_id: customer.customer_id,
          anonymous_display_label: customer.anonymous_display_label,
          customer_segment: customer.customer_segment,
          dietary_preference: customer.dietary_preference,
          budget_preference: customer.budget_preference,
          preferred_cuisines: customer.preferred_cuisines,
          student_reward_eligible: Boolean(customer.student_reward_eligible),
          has_history: hasHistory,
        }
      : null,
    campus: campus
      ? {
          campus_id: campus.campus_id,
          campus_name: campus.campus_name,
          city: campus.city,
          delivery_zone: campus.delivery_zone,
        }
      : null,
    parsed_intent: parsedIntent,
    applied_constraints: appliedConstraints,
    total_eligible_before_diversity: scoredItems.length,
  };
}

function applyDiversityRerank(items: RankedBiteItem[]): RankedBiteItem[] {
  if (items.length <= 2) return items;
  const pool = [...items];
  const result: RankedBiteItem[] = [];

  while (pool.length > 0) {
    const prev = result[result.length - 1];
    const prev2 = result[result.length - 2];

    let chosenIdx = pool.findIndex((cand) => {
      if (!prev) return true;
      const sameRest = cand.restaurant_id === prev.restaurant_id;
      const twoSameCuisine =
        prev2 &&
        cand.dish.cuisine === prev.dish.cuisine &&
        cand.dish.cuisine === prev2.dish.cuisine;
      return !sameRest && !twoSameCuisine;
    });

    if (chosenIdx === -1) {
      chosenIdx = pool.findIndex((cand) => !prev || cand.restaurant_id !== prev.restaurant_id);
    }
    if (chosenIdx === -1) {
      chosenIdx = 0;
    }

    result.push(pool.splice(chosenIdx, 1)[0]);
  }

  return result;
}
