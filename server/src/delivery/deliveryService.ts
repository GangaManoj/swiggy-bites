import Database from 'better-sqlite3';

export type DeliverySourceType =
  | 'LIVE_ETA'
  | 'HISTORICAL_MEDIAN'
  | 'SIMULATED_ETA'
  | 'UNAVAILABLE';

export interface DeliveryEstimateResult {
  restaurant_id: string;
  campus_id: string;
  estimated_delivery_minutes: number | null;
  estimated_delivery_fee: number | null;
  distance_km: number | null;
  source: DeliverySourceType;
  source_label: string;
  sample_size: number;
  estimate_timestamp: string | null;
  method_note: string;
}

function median(sorted: number[]): number | null {
  if (sorted.length === 0) return null;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return Math.round(sorted[mid]);
}

function getTimeSegment(hour: number): 'LATE_NIGHT' | 'DINNER' | 'DAYTIME' {
  if (hour >= 22 || hour < 5) return 'LATE_NIGHT';
  if (hour >= 18 && hour < 22) return 'DINNER';
  return 'DAYTIME';
}

export function getDeliveryEstimate(
  db: Database.Database,
  restaurantId: string,
  campusId: string,
  simulatedHour = 23
): DeliveryEstimateResult {
  const segment = getTimeSegment(simulatedHour);

  // 1. Try historical orders matching restaurant + campus + time segment (min 3 samples)
  const allRestCampusOrders = db
    .prepare(
      `SELECT actual_delivery_duration, order_timestamp
       FROM orders
       WHERE restaurant_id = ? AND campus_id = ? AND actual_delivery_duration IS NOT NULL AND is_demo = 0`
    )
    .all(restaurantId, campusId) as Array<{ actual_delivery_duration: number; order_timestamp: string }>;

  const segmentDurations = allRestCampusOrders
    .filter((o) => {
      const hr = new Date(o.order_timestamp).getUTCHours();
      return getTimeSegment(hr) === segment;
    })
    .map((o) => o.actual_delivery_duration)
    .sort((a, b) => a - b);

  const stored = db
    .prepare(
      `SELECT * FROM delivery_estimates WHERE restaurant_id = ? AND campus_id = ? LIMIT 1`
    )
    .get(restaurantId, campusId) as
    | {
        estimated_delivery_minutes: number | null;
        estimated_delivery_fee: number | null;
        distance_km: number | null;
        estimate_timestamp: string;
        source: DeliverySourceType;
        sample_size: number;
      }
    | undefined;

  if (segmentDurations.length >= 3) {
    const med = median(segmentDurations);
    return {
      restaurant_id: restaurantId,
      campus_id: campusId,
      estimated_delivery_minutes: med,
      estimated_delivery_fee: stored?.estimated_delivery_fee ?? 19,
      distance_km: stored?.distance_km ?? null,
      source: 'HISTORICAL_MEDIAN',
      source_label: 'Historical Estimate',
      sample_size: segmentDurations.length,
      estimate_timestamp: stored?.estimate_timestamp ?? new Date().toISOString(),
      method_note: `Median of ${segmentDurations.length} historical ${segment.toLowerCase()} orders for this restaurant & campus.`,
    };
  }

  // 2. Fall back to broader historical aggregation for restaurant across all hours
  const broadDurations = allRestCampusOrders
    .map((o) => o.actual_delivery_duration)
    .sort((a, b) => a - b);

  if (broadDurations.length > 0) {
    const med = median(broadDurations);
    return {
      restaurant_id: restaurantId,
      campus_id: campusId,
      estimated_delivery_minutes: med,
      estimated_delivery_fee: stored?.estimated_delivery_fee ?? 19,
      distance_km: stored?.distance_km ?? null,
      source: 'HISTORICAL_MEDIAN',
      source_label: 'Historical Estimate',
      sample_size: broadDurations.length,
      estimate_timestamp: stored?.estimate_timestamp ?? new Date().toISOString(),
      method_note: `Median of ${broadDurations.length} historical orders across all time segments (segment sample < 3).`,
    };
  }

  // 3. Fall back to explicit delivery_estimates table row if imported
  if (stored && stored.estimated_delivery_minutes !== null) {
    return {
      restaurant_id: restaurantId,
      campus_id: campusId,
      estimated_delivery_minutes: stored.estimated_delivery_minutes,
      estimated_delivery_fee: stored.estimated_delivery_fee,
      distance_km: stored.distance_km,
      source: stored.source === 'LIVE_ETA' ? 'LIVE_ETA' : 'SIMULATED_ETA',
      source_label: stored.source === 'LIVE_ETA' ? 'Live ETA' : 'Simulated ETA',
      sample_size: stored.sample_size ?? 0,
      estimate_timestamp: stored.estimate_timestamp,
      method_note: 'Derived from delivery_estimates table (no historical order durations for this pair).',
    };
  }

  // 4. Honest UNAVAILABLE when missing
  return {
    restaurant_id: restaurantId,
    campus_id: campusId,
    estimated_delivery_minutes: null,
    estimated_delivery_fee: null,
    distance_km: null,
    source: 'UNAVAILABLE',
    source_label: 'ETA Unavailable',
    sample_size: 0,
    estimate_timestamp: null,
    method_note: 'No historical or live delivery estimate available in dataset.',
  };
}
