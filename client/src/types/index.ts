export interface DeliveryEstimate {
  restaurant_id: string;
  campus_id: string;
  estimated_delivery_minutes: number | null;
  estimated_delivery_fee: number | null;
  distance_km: number | null;
  source: 'LIVE_ETA' | 'HISTORICAL_MEDIAN' | 'SIMULATED_ETA' | 'UNAVAILABLE';
  source_label: string;
  sample_size: number;
  estimate_timestamp: string | null;
  method_note: string;
}

export interface CustomisationOption {
  id: string;
  label: string;
  priceDelta: number;
}

export interface CustomisationGroup {
  id: string;
  title: string;
  required: boolean;
  maxSelect: number;
  options: CustomisationOption[];
}

export interface CustomisationSchema {
  groups: CustomisationGroup[];
}

export interface SelectedCustomisation {
  groupId: string;
  optionId: string;
  label: string;
  priceDelta: number;
}

export interface TaggedProductItem {
  dish_id: string;
  dish_name: string;
  price: number;
  original_price: number | null;
  dietary_type: string;
  image_url: string | null;
  requires_customisation: boolean;
  customisation_schema: CustomisationSchema | null;
  is_primary: boolean;
}

export interface ScoreComponentBreakdown {
  key: 'taste' | 'budget' | 'eta' | 'context' | 'campus' | 'quality' | 'exploration';
  label: string;
  baseWeight: number;
  effectiveWeight: number;
  rawScore: number | null;
  available: boolean;
  reason: string | null;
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
    customisation_schema: CustomisationSchema | null;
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
  delivery: DeliveryEstimate;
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

export interface ParsedIntent {
  rawQuery: string;
  parserType: 'DETERMINISTIC_RULE_BASED';
  maxBudget: number | null;
  maxEta: number | null;
  dietary: 'veg' | 'non-veg' | 'egg' | null;
  spiceLevel: 'hot' | 'medium' | 'mild' | null;
  proteinMode: boolean;
  lateNight: boolean;
  sweetMode: boolean;
  groupSize: number | null;
  cuisines: string[];
  keywords: string[];
  appliedRules: string[];
}

export interface CustomerProfile {
  customer_id: string;
  campus_id: string;
  anonymous_display_label: string;
  customer_segment: string | null;
  dietary_preference: string | null;
  budget_preference: number | null;
  preferred_cuisines: string | null;
  preferred_order_time: string | null;
  student_reward_eligible: boolean;
  historical_order_count?: number;
  derived_avg_spend?: number | null;
  has_history?: boolean;
}

export interface CampusInfo {
  campus_id: string;
  campus_name: string;
  city: string;
  delivery_zone: string;
  student_population?: number;
}

export interface CartItem {
  cart_item_id: string;
  dish_id: string;
  restaurant_id: string;
  restaurant_name: string;
  dish_name: string;
  dietary_type: string;
  image_url: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  selected_options: SelectedCustomisation[];
}

export interface CartState {
  session_id: string;
  restaurant_id: string | null;
  restaurant_name: string | null;
  items: CartItem[];
  total_count: number;
  subtotal: number;
  discount: number;
  applied_reward_label: string | null;
  tax: number;
  delivery_fee: number;
  final_payable: number;
  delivery: DeliveryEstimate | null;
}

export interface BiteFilterState {
  maxBudget: number | null;
  maxEta: number | null;
  dietary: 'veg' | null;
  proteinMode: boolean;
  lateNight: boolean;
  examNight: boolean;
  matchNight: boolean;
  sweetMode: boolean;
  trendingOnly: boolean;
  searchQuery: string;
  competitionPreset: boolean;
}
